'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { BookmarkPlus, Loader2 } from 'lucide-react';
import useSWR from 'swr';
import { User } from '@/lib/db/schema';

import { Tr, useTr } from '@/lib/i18n/client';
const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function SaveSearchButton() {
  const searchParams = useSearchParams();
  const { data: user } = useSWR<User>('/api/user', fetcher);
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  const searchParamsObj: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    searchParamsObj[key] = value;
  });

  const hasFilters = Object.keys(searchParamsObj).length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/saved-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          searchParams: searchParamsObj,
          emailAlerts: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || tr('Failed to save search'));
      }
      setOpen(false);
      setName('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : tr('Failed to save search'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 h-10 sm:h-9 rounded-lg">
          <BookmarkPlus className="h-4 w-4" />
          {/* Icon only on a phone, where the sort menu needs the room. */}
          <span className="sr-only sm:not-sr-only"><Tr>Save this search</Tr></span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle><Tr>Save search alert</Tr></DialogTitle>
            <DialogDescription>
              <Tr>
                {hasFilters
                  ? 'Get notified when new listings match your current filters.'
                  : 'Save your current search to get alerts for new listings. Add filters above for better results.'}
              </Tr>
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="search-name"><Tr>Name</Tr></Label>
            <Input
              id="search-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tr('e.g. Colombo 2-bed under 50k')}
              className="mt-2"
              required
            />
            {error && (
              <p className="text-sm text-red-600 mt-2"><Tr>{error}</Tr></p>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              <Tr>Cancel</Tr>
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <Tr>Saving...</Tr>
                </>
              ) : (
                <Tr>Save</Tr>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
