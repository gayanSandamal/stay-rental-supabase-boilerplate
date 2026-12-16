'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Home, List, Settings, Menu, Shield, Bell, BarChart3, Building2, Plug } from 'lucide-react';

import { Tr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';

export default function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const navItems = [
    { href: '/dashboard', icon: Home, label: msg('Overview') },
    { href: '/dashboard/listings', icon: List, label: msg('Listings') },
    { href: '/dashboard/analytics', icon: BarChart3, label: msg('Analytics') },
    // Broker pivot (gated behind enableSelfServeBusinessAccounts) — always
    // shown; the page itself renders a short explainer when the flag is off,
    // same pattern as every other flag-gated dashboard surface.
    { href: '/dashboard/business-account', icon: Building2, label: msg('Business Account') },
    { href: '/dashboard/saved-searches', icon: Bell, label: msg('Saved Alerts') },
    { href: '/dashboard/connected-apps', icon: Plug, label: msg('Connected apps') },
    { href: '/dashboard/general', icon: Settings, label: msg('Settings') },
    { href: '/dashboard/security', icon: Shield, label: msg('Security') },
  ];

  return (
    <div className="flex flex-col min-h-[calc(100dvh-68px)] max-w-7xl mx-auto w-full">
      {/* Mobile header */}
      <div className="lg:hidden flex items-center justify-between bg-white border-b border-gray-200 p-4">
        <div className="flex items-center">
          <span className="font-medium"><Tr>Dashboard</Tr></span>
        </div>
        <Button
          className="-mr-3"
          variant="ghost"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        >
          <Menu className="h-6 w-6" />
          <span className="sr-only"><Tr>Toggle sidebar</Tr></span>
        </Button>
      </div>

      <div className="flex flex-1 overflow-hidden h-full">
        {/* Sidebar */}
        <aside
          className={`w-64 bg-white lg:bg-gray-50 border-r border-gray-200 lg:block ${
            isSidebarOpen ? 'block' : 'hidden'
          } lg:relative absolute inset-y-0 left-0 z-40 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <nav className="h-full overflow-y-auto p-4">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href} passHref>
                <Button
                  variant={pathname === item.href ? 'secondary' : 'ghost'}
                  className={`shadow-none my-1 w-full justify-start ${
                    pathname === item.href ? 'bg-gray-100' : ''
                  }`}
                  onClick={() => setIsSidebarOpen(false)}
                >
                  <item.icon className="h-4 w-4" />
                  <Tr>{item.label}</Tr>
                </Button>
              </Link>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-0 lg:p-4">{children}</main>
      </div>
    </div>
  );
}
