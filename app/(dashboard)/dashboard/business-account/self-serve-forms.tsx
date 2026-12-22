'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FormBuilder } from '@/components/form-builder';
import { formConfigs } from '@/lib/forms';
import { Card, CardContent } from '@/components/ui/card';

import { Tr, useTr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';

/**
 * Self-serve business-account creation (broker pivot Phase 1 remainder —
 * before this, provisioning was 100% back-office, per STATUS.md). Same
 * FormBuilder config as the back-office flow; only the submit target and
 * redirect differ.
 */
export function CreateBusinessAccountForm() {
  const router = useRouter();

  const handleSubmit = async (data: Record<string, any>) => {
    const response = await fetch('/api/business-accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        address: data.address || null,
      }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || msg('Failed to create business account'));
    }
    router.refresh();
  };

  return (
    <FormBuilder
      config={{
        ...formConfigs.businessAccount,
        onSubmit: handleSubmit,
        onCancel: () => router.back(),
      }}
    />
  );
}

export function InviteTeamMemberForm({ businessAccountId }: { businessAccountId: number }) {
  const router = useRouter();
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (data: Record<string, any>) => {
    // Resolved server-side by email now, not via GET /api/user?email= —
    // that route is admin/ops-only (it returns phone/subscription PII), so
    // every self-serve invite 404'd for a caller who is neither. See
    // app/api/business-accounts/[id]/members/route.ts.
    const response = await fetch(`/api/business-accounts/${businessAccountId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: data.email, role: data.role || 'member' }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || msg('Failed to invite team member'));
    }
    setSuccess(true);
    setTimeout(() => {
      setSuccess(false);
      router.refresh();
    }, 1500);
  };

  if (success) {
    return (
      <Card>
        <CardContent className="pt-6 text-sm text-emerald-700">
          <Tr>Team member added.</Tr>
        </CardContent>
      </Card>
    );
  }

  return (
    <FormBuilder config={{ ...formConfigs.addTeamMember, onSubmit: handleSubmit }} />
  );
}

export function RemoveTeamMemberButton({
  businessAccountId,
  memberId,
}: {
  businessAccountId: number;
  memberId: number;
}) {
  const router = useRouter();
  const tr = useTr();
  const [loading, setLoading] = useState(false);

  const handleRemove = async () => {
    if (!confirm(tr('Remove this team member?'))) return;
    setLoading(true);
    try {
      const response = await fetch(
        `/api/business-accounts/${businessAccountId}/members/${memberId}`,
        { method: 'DELETE' }
      );
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || tr('Failed to remove team member'));
      }
      router.refresh();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleRemove}
      disabled={loading}
      className="text-xs text-red-600 hover:text-red-800 disabled:opacity-50"
    >
      <Tr>{loading ? 'Removing…' : 'Remove'}</Tr>
    </button>
  );
}
