'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Home, LogOut } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { signOut } from '@/app/(login)/actions';
import { User } from '@/lib/db/schema';
import useSWR, { useSWRConfig } from 'swr';
import { T } from '@/lib/i18n/client';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function UserMenu() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { data: user } = useSWR<User>('/api/user', fetcher);
  const { mutate } = useSWRConfig();

  // Only render dropdown after mount to avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);


  if (!user) {
    return (
      <Button asChild className="flex-shrink-0 h-10">
        <Link href="/sign-in"><T k="footer.link.signIn" /></Link>
      </Button>
    );
  }

  // Render a placeholder during SSR to avoid hydration mismatch
  if (!mounted) {
    return (
      <Avatar className="cursor-pointer size-9">
        <AvatarImage alt={user.name || ''} />
        <AvatarFallback>
          {user.email
            .split(' ')
            .map((n) => n[0])
            .join('')}
        </AvatarFallback>
      </Avatar>
    );
  }

  return (
    <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
      <DropdownMenuTrigger>
        <Avatar className="cursor-pointer size-9">
          <AvatarImage alt={user.name || ''} />
          <AvatarFallback>
            {user.email
              .split(' ')
              .map((n) => n[0])
              .join('')}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="flex flex-col gap-1">
        <DropdownMenuItem className="cursor-pointer">
          <Link href="/dashboard" className="flex w-full items-center">
            <Home className="mr-2 h-4 w-4" />
            <span><T k="user.dashboard" /></span>
          </Link>
        </DropdownMenuItem>
        {(user.role === 'admin' || user.role === 'ops') && (
          <DropdownMenuItem className="cursor-pointer">
            <Link href="/back-office" className="flex w-full items-center">
              <span className="mr-2">🏢</span>
              <span>Back Office</span>
            </Link>
          </DropdownMenuItem>
        )}
        {/*
          THE CACHE IS CLEARED ON SUBMIT, NOT AFTER.

          `signOut` ends in `redirect('/')`, so nothing written after awaiting it
          ever runs — and the redirect is a CLIENT-SIDE navigation, so this menu
          (it lives in app/(dashboard)/layout.tsx, above every page) is never
          remounted and SWR never refetches. The root layout does hand down a
          fresh `/api/user` fallback, but SWR only consults `fallback` when the
          key has no cached value, and by then it has one: the signed-in user.

          Result before this: the avatar stayed in the header, along with the
          notification bell and the Save Search button — every `/api/user`
          reader — until something unrelated happened to trigger a revalidation.

          `onSubmit` runs before the action is dispatched, so writing null here
          flips all of them the instant the click lands. `revalidate: false`
          because a refetch would race the sign-out and could re-cache the user
          that is in the middle of being signed out.
        */}
        <form
          action={signOut}
          onSubmit={() => {
            mutate('/api/user', null, { revalidate: false });
          }}
          className="w-full"
        >
          <button type="submit" className="flex w-full">
            <DropdownMenuItem className="w-full flex-1 cursor-pointer">
              <LogOut className="mr-2 h-4 w-4" />
              <span><T k="user.signOut" /></span>
            </DropdownMenuItem>
          </button>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

