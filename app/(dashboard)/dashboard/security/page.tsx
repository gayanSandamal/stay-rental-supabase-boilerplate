'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Lock, Trash2, Loader2, AlertTriangle } from 'lucide-react';
import { useActionState } from 'react';
import { updatePassword, deleteAccount } from '@/app/(login)/actions';
import { useRouter } from 'next/navigation';

import { Tr, useTr } from '@/lib/i18n/client';

type PasswordState = {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
  error?: string;
  success?: string;
};

type DeleteState = {
  password?: string;
  error?: string;
  success?: string;
};

export default function SecurityPage() {
  const tr = useTr();
  const router = useRouter();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [passwordState, passwordAction, isPasswordPending] = useActionState<
    PasswordState,
    FormData
  >(updatePassword, {});

  const [deleteState, deleteAction, isDeletePending] = useActionState<
    DeleteState,
    FormData
  >(deleteAccount, {});

  return (
    <section className="flex-1 p-4 lg:p-8">
      <h1 className="text-lg lg:text-2xl font-medium text-gray-900 mb-6">
        <Tr>Security Settings</Tr>
      </h1>
      
      <Card className="mb-8">
        <CardHeader>
          <CardTitle><Tr>Password</Tr></CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" action={passwordAction}>
            <div>
              <Label htmlFor="current-password" className="mb-2">
                <Tr>Current Password</Tr>
              </Label>
              <Input
                id="current-password"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                minLength={8}
                maxLength={100}
                defaultValue={passwordState.currentPassword}
              />
            </div>
            <div>
              <Label htmlFor="new-password" className="mb-2">
                <Tr>New Password</Tr>
              </Label>
              <Input
                id="new-password"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={100}
                defaultValue={passwordState.newPassword}
              />
            </div>
            <div>
              <Label htmlFor="confirm-password" className="mb-2">
                <Tr>Confirm New Password</Tr>
              </Label>
              <Input
                id="confirm-password"
                name="confirmPassword"
                type="password"
                required
                minLength={8}
                maxLength={100}
                defaultValue={passwordState.confirmPassword}
              />
            </div>
            {passwordState.error && (
              <p className="text-red-500 text-sm"><Tr>{passwordState.error}</Tr></p>
            )}
            {passwordState.success && (
              <p className="text-green-500 text-sm"><Tr>{passwordState.success ?? ''}</Tr></p>
            )}
            <Button
              type="submit"
              className="bg-teal-800 hover:bg-teal-900 text-white"
              disabled={isPasswordPending}
            >
              {isPasswordPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  <Tr>Updating...</Tr>
                </>
              ) : (
                <>
                  <Lock className="mr-2 h-4 w-4" />
                  <Tr>Update Password</Tr>
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="text-red-600"><Tr>Delete Account</Tr></CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-start">
                <AlertTriangle className="h-5 w-5 text-red-600 mr-2 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-800 mb-1">
                    <Tr>Warning: This action cannot be undone</Tr>
                  </p>
                  <p className="text-sm text-red-700">
                    <Tr>Deleting your account will permanently remove all your data including:</Tr>
                  </p>
                  <ul className="text-sm text-red-700 mt-2 ml-4 list-disc">
                    <li><Tr>Your profile information</Tr></li>
                    <li><Tr>All your listings (if you're a landlord)</Tr></li>
                    <li><Tr>All your saved searches</Tr></li>
                    <li><Tr>Your viewing requests</Tr></li>
                  </ul>
                  <p className="text-sm text-red-700 mt-2">
                    <Tr>You will be signed out immediately and will not be able to recover your account.</Tr>
                  </p>
                </div>
              </div>
            </div>

            {!showDeleteConfirm ? (
              <Button
                type="button"
                variant="destructive"
                className="bg-red-600 hover:bg-red-700"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                <Tr>Delete My Account</Tr>
              </Button>
            ) : (
          <form action={deleteAction} className="space-y-4">
            <div>
              <Label htmlFor="delete-password" className="mb-2">
                <Tr>Confirm Password</Tr>
              </Label>
              <Input
                id="delete-password"
                name="password"
                type="password"
                    placeholder={tr('Enter your password to confirm')}
                required
                minLength={8}
                maxLength={100}
                    autoComplete="current-password"
                defaultValue={deleteState.password}
              />
                  <p className="text-xs text-gray-500 mt-1">
                    <Tr>Enter your current password to confirm account deletion</Tr>
                  </p>
            </div>
            {deleteState.error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <p className="text-red-600 text-sm"><Tr>{deleteState.error}</Tr></p>
                  </div>
                )}
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={isDeletePending}
                  >
                    <Tr>Cancel</Tr>
                  </Button>
            <Button
              type="submit"
              variant="destructive"
              className="bg-red-600 hover:bg-red-700"
              disabled={isDeletePending}
            >
              {isDeletePending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  <Tr>Deleting...</Tr>
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                        <Tr>Permanently Delete Account</Tr>
                </>
              )}
            </Button>
                </div>
          </form>
            )}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
