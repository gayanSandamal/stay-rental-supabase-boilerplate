'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Archive, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { msg } from '@/lib/i18n/msg';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { AlertDialog } from '@/components/alert-dialog';

import { Tr } from '@/lib/i18n/client';

interface ArchiveListingButtonProps {
  listingId: number;
  currentStatus: string;
}

export function ArchiveListingButton({ listingId, currentStatus }: ArchiveListingButtonProps) {
  const router = useRouter();
  const [isArchiving, setIsArchiving] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showAlertDialog, setShowAlertDialog] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');

  const handleArchive = async () => {
    setIsArchiving(true);
    try {
      const response = await fetch(`/api/listings/${listingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'archived' }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || msg('Failed to archive listing'));
      }

      setShowConfirmDialog(false);
      router.refresh();
    } catch (error: any) {
      setAlertMessage(error.message || msg('Failed to archive listing'));
      setShowAlertDialog(true);
    } finally {
      setIsArchiving(false);
    }
  };

  // Don't show if already archived
  if (currentStatus === 'archived') {
    return null;
  }

  return (
    <>
      <Button
        onClick={() => setShowConfirmDialog(true)}
        disabled={isArchiving}
        variant="outline"
        className="w-full"
      >
        {isArchiving ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            <Tr>Archiving...</Tr>
          </>
        ) : (
          <>
            <Archive className="mr-2 h-4 w-4" />
            <Tr>Archive Listing</Tr>
          </>
        )}
      </Button>

      <ConfirmationDialog
        open={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        title={msg('Archive Listing')}
        description={msg('Are you sure you want to archive this listing? It will no longer be visible to the public.')}
        confirmText={msg('Archive')}
        cancelText={msg('Cancel')}
        variant="default"
        onConfirm={handleArchive}
        isLoading={isArchiving}
      />

      <AlertDialog
        open={showAlertDialog}
        onOpenChange={setShowAlertDialog}
        title={msg('Error')}
        message={alertMessage}
        variant="error"
      />
    </>
  );
}

