import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUser } from '@/lib/db/queries';
import { setAccountName } from '@/lib/auth/phone-identity';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
});

/**
 * The mandatory name step right after a brand-new phone sign-up. Separate
 * from updateAccount (app/(login)/actions.ts) because that action also
 * changes email and calls Supabase's updateUser — a phone account may have no
 * real email to change, and this screen only ever needs the one field.
 */
export async function POST(request: NextRequest) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid name' }, { status: 400 });
  }

  await setAccountName(user.id, parsed.data.name);
  return NextResponse.json({ ok: true });
}
