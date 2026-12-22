'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { CircleIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { requestPasswordReset } from '../actions';
import type { ActionState } from '@/lib/auth/middleware';
import { WhatsAppSignInLink } from '@/components/whatsapp-signin-link';

import { Tr, useTr } from '@/lib/i18n/client';

export default function ForgotPasswordPage() {
  const tr = useTr();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    requestPasswordReset,
    { error: '', success: '' }
  );

  return (
    <div className="min-h-[100dvh] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gray-50">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <CircleIcon className="h-12 w-12 text-orange-500" />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          <Tr>Reset your password</Tr>
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          <Tr>Enter the email address associated with your account and we&apos;ll
          send you a link to reset your password.</Tr>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <form className="space-y-6" action={formAction}>
          <div>
            <Label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700"
            >
              <Tr>Email</Tr>
            </Label>
            <div className="mt-1">
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                defaultValue={state.email}
                required
                maxLength={255}
                className="appearance-none rounded-full relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-orange-500 focus:border-orange-500 focus:z-10 sm:text-sm"
                placeholder={tr('Enter your email')}
              />
            </div>
          </div>

          {state?.error && (
            <div className="text-red-500 text-sm"><Tr>{state.error}</Tr></div>
          )}
          {state?.success && !state.error && (
            <div className="text-green-600 text-sm"><Tr>{state.success}</Tr></div>
          )}

          <div>
            <Button
              type="submit"
              className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-full shadow-sm text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 h-10"
              disabled={pending}
            >
              {pending ? (
                <>
                  <Loader2 className="animate-spin mr-2 h-4 w-4" />
                  <Tr>Sending link...</Tr>
                </>
              ) : (
                <Tr>Send reset link</Tr>
              )}
            </Button>
          </div>
        </form>

        {/* A WhatsApp landlord's reset email goes to a placeholder domain nobody
            reads, so the form above can never help them. */}
        <WhatsAppSignInLink className="mt-6" />

        <div className="mt-6 text-center text-sm text-gray-600">
          <Link
            href="/sign-in"
            className="text-orange-600 hover:text-orange-700 hover:underline"
          >
            <Tr>Back to sign in</Tr>
          </Link>
        </div>
      </div>
    </div>
  );
}

