'use server';

import { isReservedWaEmail } from '@/lib/intake/landlord-identity';
import { z } from 'zod';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { users, type NewUser, type User } from '@/lib/db/schema';
import { redirect, unstable_rethrow } from 'next/navigation';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { getUser } from '@/lib/db/queries';
import {
  validatedAction,
  validatedActionWithUser
} from '@/lib/auth/middleware';
import { addContactToResend } from '@/lib/email';
import { checkRateLimit } from '@/lib/rate-limit';

import { msg } from '@/lib/i18n/msg';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://easyrent.lk';
const AUTH_TIMEOUT_MS = 15_000;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(message)), ms)
    ),
  ]);
}

/**
 * Neutralizes a redirect target down to just its path.
 *
 * `redirect` arrives on `formData` from an unauthenticated visitor's own query
 * string (see login.tsx), so it can never be trusted as-is. `startsWith('/')`
 * alone does NOT rule out `//evil.com` — a Location header starting with `//`
 * is protocol-relative, and browsers resolve it off-site. Resolving through
 * `URL` and keeping only pathname+search discards any host a crafted value
 * tried to smuggle in, whatever shape it took.
 */
function safeRedirectPath(raw: string | null): string | null {
  if (!raw || !raw.startsWith('/')) return null;
  const url = new URL(raw, baseUrl);
  return url.pathname + url.search;
}

/** Server actions get no `Request` — pull the client IP straight from headers. */
async function clientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return hdrs.get('x-real-ip') || '127.0.0.1';
}

const AUTH_RATE_LIMIT_MSG = 'Too many attempts. Please wait a minute and try again.';

const signInSchema = z.object({
  email: z.string().email().min(3).max(255),
  password: z.string().min(8).max(100)
});

export const signIn = validatedAction(signInSchema, async (data, formData) => {
  const { email, password } = data;

  const { allowed } = checkRateLimit(await clientIp(), 'POST', '/sign-in');
  if (!allowed) {
    return { error: AUTH_RATE_LIMIT_MSG, email, password };
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch (err) {
    unstable_rethrow(err);
    console.error('[signIn] createClient failed:', err);
    return {
      error: msg('Authentication service is not configured. Please contact support.'),
      email,
      password
    };
  }

  let authData: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>['data'];
  let authError: Awaited<ReturnType<typeof supabase.auth.signInWithPassword>>['error'];

  try {
    const result = await withTimeout(
      supabase.auth.signInWithPassword({ email, password }),
      AUTH_TIMEOUT_MS,
      'Sign in is taking too long. Please check your connection and try again.'
    );
    authData = result.data;
    authError = result.error;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('[signIn] Supabase signInWithPassword failed:', err);
    return {
      error: msg.includes('too long') ? msg : 'Sign in failed. Please try again.',
      email,
      password
    };
  }

  if (authError) {
    // Credentials were correct — Supabase only returns this code once the
    // password has already checked out — so naming the real cause here does
    // not leak anything an "Invalid email or password" message wouldn't
    // already confirm. Without this, a renter who hasn't clicked the
    // verification link yet sees a wrong-password error on a correct
    // password and has no way to know they need to check their inbox.
    if (authError.code === 'email_not_confirmed') {
      return {
        error: msg('Please verify your email before signing in. Check your inbox for the verification link we sent when you signed up.'),
        email,
        password
      };
    }
    return {
      error: msg('Invalid email or password. Please try again.'),
      email,
      password
    };
  }

  const authUser = authData.user;
  if (!authUser) {
    return {
      error: msg('Invalid email or password. Please try again.'),
      email,
      password
    };
  }

  // Load app user for role-based redirect
  const [foundUser] = await db
    .select()
    .from(users)
    .where(
      and(eq(users.authUserId, authUser.id), isNull(users.deletedAt))
    )
    .limit(1);

  if (foundUser) {
    addContactToResend(
      foundUser.email,
      foundUser.name,
      foundUser.role,
      foundUser.subscriptionTier || 'free',
    ).catch(() => {});
  }

  const redirectTo = safeRedirectPath(formData.get('redirect') as string | null);
  if (redirectTo) {
    redirect(redirectTo);
  } else if (foundUser?.role === 'ops' || foundUser?.role === 'admin') {
    redirect('/dashboard');
  } else if (foundUser?.role === 'landlord') {
    redirect('/dashboard');
  } else {
    redirect('/listings');
  }
});


/**
 * Placeholder addresses belong to WhatsApp landlord accounts, which sign in
 * only via their access link. Allowing anyone to register or claim one would
 * hand over that landlord's listings.
 */
const notReservedEmail = (email: string) => !isReservedWaEmail(email);
const RESERVED_EMAIL_MSG = 'This email address is not available';

// NOTE: `plan` is deliberately absent.
//
// It used to be `z.string().optional()`, piped straight from `?plan=` in the
// URL into `subscriptionTier`. `/sign-up?plan=premium` therefore granted
// Premium for free, with no `subscriptionExpiresAt` — so `isUserPremium` was
// true forever. That gates exclusive-listing creation, exclusive-listing
// visibility, unlimited saved searches and the 24h early-access head start.
//
// The tier is a billing outcome. It is never a signup input, and payment is
// manual and ops-activated (see CLAUDE.md), so nothing here may set it.
//
// This schema is intentionally NOT `.strict()`: `validatedAction` parses over
// FormData, and cached HTML still posting `plan=premium` must be silently
// dropped rather than 400'd at an existing user mid-signup.
const signUpSchema = z.object({
  email: z.string().email().refine(notReservedEmail, RESERVED_EMAIL_MSG),
  password: z.string().min(8),
  confirmPassword: z.string().min(8),
  role: z.enum(['tenant', 'landlord']).optional(),
});

export const signUp = validatedAction(signUpSchema, async (data, formData) => {
  const { email, password, confirmPassword, role = 'tenant' } = data;

  if (password !== confirmPassword) {
    return {
      error: msg('Passwords do not match.'),
      email,
      password
    };
  }

  const { allowed } = checkRateLimit(await clientIp(), 'POST', '/sign-up');
  if (!allowed) {
    return { error: AUTH_RATE_LIMIT_MSG, email, password };
  }

  let supabase;
  try {
    supabase = await createClient();
  } catch (err) {
    unstable_rethrow(err);
    console.error('[signUp] createClient failed:', err);
    return {
      error: msg('Authentication service is not configured. Please contact support.'),
      email,
      password
    };
  }

  let authData: Awaited<ReturnType<typeof supabase.auth.signUp>>['data'];
  let authError: Awaited<ReturnType<typeof supabase.auth.signUp>>['error'];

  try {
    const result = await withTimeout(
      supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${process.env.NEXT_PUBLIC_BASE_URL ?? baseUrl}/auth/callback?next=/sign-in`
        }
      }),
      AUTH_TIMEOUT_MS,
      'Sign up is taking too long. Please check your connection and try again.'
    );
    authData = result.data;
    authError = result.error;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    console.error('[signUp] Supabase signUp failed:', err);
    return {
      error: msg.includes('too long') ? msg : 'Sign up failed. Please try again.',
      email,
      password
    };
  }

  if (authError) {
    const reason = authError.message?.toLowerCase() ?? '';
    if (reason.includes('already registered')) {
      // Generic message — do not confirm whether an email is already registered
      // (avoids account enumeration).
      return {
        error: msg('We couldn\'t create an account with these details. If you already have an account, please sign in or reset your password.'),
        email,
        password
      };
    }
    if (reason.includes('rate limit') || reason.includes('rate_limit')) {
      return {
        error: msg('Too many sign-up attempts. Please try again in about an hour.'),
        email,
        password
      };
    }
    return {
      error: authError.message || 'Failed to create account. Please try again.',
      email,
      password
    };
  }

  const authUser = authData.user;
  if (!authUser) {
    return {
      error: msg('Failed to create user. Please try again.'),
      email,
      password
    };
  }

  const newUser: NewUser = {
    email,
    authUserId: authUser.id,
    role: role as 'tenant' | 'landlord',
    subscriptionTier: 'free',
  };

  let createdUser: User | undefined;

  // Trigger (0020) may have already created the user; check first
  const [existingByAuth] = await db
    .select()
    .from(users)
    .where(eq(users.authUserId, authUser.id))
    .limit(1);

  if (existingByAuth) {
    createdUser = existingByAuth;
    // The 0020 trigger already created the row as tenant/free. Reconcile the
    // ROLE only — a landlord signup must still land as a landlord.
    //
    // subscriptionTier is deliberately not touched here. This branch was the
    // second, quieter half of the free-Premium grant: it re-applied the same
    // `plan === 'premium'` decision through an UPDATE, so fixing only the
    // insert above would have left the hole open on every account the trigger
    // won the race for.
    const targetRole = role as 'tenant' | 'landlord';
    if (existingByAuth.role !== targetRole) {
      await db
        .update(users)
        .set({ role: targetRole, updatedAt: new Date() })
        .where(eq(users.id, existingByAuth.id));
      createdUser = { ...existingByAuth, role: targetRole };
    }
  }

  if (!createdUser) {
    try {
      const [inserted] = await db.insert(users).values(newUser).returning();
      createdUser = inserted;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      const message = err instanceof Error ? err.message : String(err);
      const constraint = (err as { constraint?: string })?.constraint;
      const detail = (err as { detail?: string })?.detail;
      console.error('[signUp] db.insert failed:', {
        code,
        message,
        constraint,
        detail,
        err: err instanceof Error ? { name: err.name, message: err.message, stack: err.stack } : err
      });

      if (code === '23505') {
        // Unique constraint violation - user may exist from prior partial sign-up
        const [existingByAuthId] = await db
          .select()
          .from(users)
          .where(eq(users.authUserId, authUser.id))
          .limit(1);
        const [existingByEmail] = await db
          .select()
          .from(users)
          .where(and(eq(users.email, email), isNull(users.deletedAt)))
          .limit(1);

        if (existingByAuthId) {
          // Orphan auth user from prior failed sign-up - app user exists, treat as success
          createdUser = existingByAuthId;
        } else if (existingByEmail) {
          // Generic message — do not confirm the email is registered.
          return {
            error: msg('We couldn\'t create an account with these details. If you already have an account, please sign in or reset your password.'),
            email,
            password
          };
        } else {
          return {
            error: msg('An account with this email may already exist. Please sign in or use a different email.'),
            email,
            password
          };
        }
      } else {
        return {
          error: msg('We couldn\'t create your account. Please try again or contact support.'),
          email,
          password
        };
      }
    }
  }

  if (!createdUser) {
    return {
      error: msg('Failed to create user. Please try again.'),
      email,
      password
    };
  }

  addContactToResend(
    createdUser.email,
    createdUser.name,
    createdUser.role,
    createdUser.subscriptionTier || 'free',
  ).catch(() => {});

  const redirectTo = safeRedirectPath(formData.get('redirect') as string | null);
  const url = new URL(redirectTo ?? '/sign-in', baseUrl);
  url.searchParams.set('signed_up', '1');
  redirect(url.pathname + url.search);
});

const requestPasswordResetSchema = z.object({
  email: z.string().email().min(3).max(255),
});

export const requestPasswordReset = validatedAction(
  requestPasswordResetSchema,
  async (data) => {
    const { email } = data;

    const genericResponse = {
      success:
        msg('If an account exists for this email, we\'ve sent a password reset link.'),
      email,
    };

    const [foundUser] = await db
      .select()
      .from(users)
      .where(and(eq(users.email, email), isNull(users.deletedAt)))
      .limit(1);

    if (!foundUser) {
      return genericResponse;
    }

    // Only users with auth_user_id (Supabase Auth) can use Supabase reset
    if (!foundUser.authUserId) {
      return genericResponse;
    }

    const supabase = await createClient();

    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${baseUrl}/auth/callback?next=/reset-password`,
    });

    return genericResponse;
  }
);

const resetPasswordSchema = z.object({
  newPassword: z.string().min(8).max(100),
  confirmPassword: z.string().min(8).max(100),
});

export const resetPassword = validatedAction(
  resetPasswordSchema,
  async (data) => {
    const { newPassword, confirmPassword } = data;

    if (newPassword !== confirmPassword) {
      return {
        newPassword,
        confirmPassword,
        error: msg('New password and confirmation do not match.'),
      };
    }

    const supabase = await createClient();

    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) {
      return {
        newPassword,
        confirmPassword,
        error:
          msg('This reset link is invalid or has expired. Please request a new one.'),
      };
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      return {
        newPassword,
        confirmPassword,
        error: error.message || 'Failed to update password. Please try again.',
      };
    }

    return {
      success: msg('Your password has been reset. You can now sign in with your new password.'),
    };
  }
);

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/');
}

const updatePasswordSchema = z.object({
  currentPassword: z.string().min(8).max(100),
  newPassword: z.string().min(8).max(100),
  confirmPassword: z.string().min(8).max(100)
});

export const updatePassword = validatedActionWithUser(
  updatePasswordSchema,
  async (data, _, user) => {
    const { currentPassword, newPassword, confirmPassword } = data;

    const supabase = await createClient();

    if (user.authUserId) {
      // Supabase Auth user: verify via sign-in, then update
      const { error: signInError } =
        await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        });

      if (signInError) {
        return {
          currentPassword,
          newPassword,
          confirmPassword,
          error: msg('Current password is incorrect.')
        };
      }

      if (currentPassword === newPassword) {
        return {
          currentPassword,
          newPassword,
          confirmPassword,
          error: msg('New password must be different from the current password.')
        };
      }

      if (confirmPassword !== newPassword) {
        return {
          currentPassword,
          newPassword,
          confirmPassword,
          error: msg('New password and confirmation password do not match.')
        };
      }

      const { error } = await supabase.auth.updateUser({ password: newPassword });

      if (error) {
        return {
          currentPassword,
          newPassword,
          confirmPassword,
          error: error.message || 'Failed to update password.'
        };
      }

      return { success: msg('Password updated successfully.') };
    }

    // Legacy user with password_hash (no auth_user_id)
    if (!user.passwordHash) {
      return {
        currentPassword,
        newPassword,
        confirmPassword,
        error: msg('Please use the password reset flow to set a new password.')
      };
    }

    const { comparePasswords, hashPassword } = await import('@/lib/auth/session');
    const isPasswordValid = await comparePasswords(
      currentPassword,
      user.passwordHash
    );

    if (!isPasswordValid) {
      return {
        currentPassword,
        newPassword,
        confirmPassword,
        error: msg('Current password is incorrect.')
      };
    }

    if (currentPassword === newPassword) {
      return {
        currentPassword,
        newPassword,
        confirmPassword,
        error: msg('New password must be different from the current password.')
      };
    }

    if (confirmPassword !== newPassword) {
      return {
        currentPassword,
        newPassword,
        confirmPassword,
        error: msg('New password and confirmation password do not match.')
      };
    }

    const newPasswordHash = await hashPassword(newPassword);

    await db
      .update(users)
      .set({ passwordHash: newPasswordHash, updatedAt: new Date() })
      .where(eq(users.id, user.id));

    return { success: msg('Password updated successfully.') };
  }
);

const deleteAccountSchema = z.object({
  password: z.string().min(8).max(100)
});

export const deleteAccount = validatedActionWithUser(
  deleteAccountSchema,
  async (data, _, user) => {
    const { password } = data;

    const supabase = await createClient();

    if (user.authUserId) {
      const { error } = await supabase.auth.signInWithPassword({
        email: user.email,
        password,
      });

      if (error) {
        return {
          password,
          error: msg('Incorrect password. Please try again.')
        };
      }
    } else if (user.passwordHash) {
      const { comparePasswords } = await import('@/lib/auth/session');
      const isPasswordValid = await comparePasswords(password, user.passwordHash);
      if (!isPasswordValid) {
        return {
          password,
          error: msg('Incorrect password. Please try again.')
        };
      }
    } else {
      return {
        password,
        error: msg('Incorrect password. Please try again.')
      };
    }

    try {
      const timestamp = Date.now();
      let uniqueEmail = `${user.email}-${user.id}-deleted-${timestamp}`;

      if (uniqueEmail.length > 255) {
        const suffix = `-${user.id}-deleted-${timestamp}`;
        const emailPrefix = user.email.substring(0, 255 - suffix.length);
        uniqueEmail = `${emailPrefix}${suffix}`;
      }

      await db
        .update(users)
        .set({
          deletedAt: new Date(),
          email: uniqueEmail
        })
        .where(eq(users.id, user.id));

      await supabase.auth.signOut();
    } catch (error: any) {
      console.error('Error deleting account:', error);

      let errorMessage = 'Failed to delete account. Please try again or contact support.';

      if (error.code === '23505') {
        errorMessage = 'An error occurred while updating your account. Please contact support.';
      } else if (error.message) {
        errorMessage = `Error: ${error.message}`;
      }

      return {
        password: '',
        error: errorMessage
      };
    }

    redirect('/sign-in?deleted=true');
  }
);

const updateAccountSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address').refine(notReservedEmail, RESERVED_EMAIL_MSG)
});

export const updateAccount = validatedActionWithUser(
  updateAccountSchema,
  async (data, _, user) => {
    const { name, email } = data;

    const supabase = await createClient();

    if (user.authUserId) {
      const { error } = await supabase.auth.updateUser({ email });
      if (error) {
        return { name, email: user.email, error: error.message };
      }
    }

    await db.update(users).set({ name, email, updatedAt: new Date() }).where(eq(users.id, user.id));

    return { name, success: msg('Account updated successfully.') };
  }
);
