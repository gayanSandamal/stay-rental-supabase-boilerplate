import { Suspense } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Plug, Unplug } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getUser } from '@/lib/db/queries';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { loadFeatureFlags } from '@/lib/feature-flags-store';
import { listGrantsForUser } from '@/lib/mcp/oauth/store';
import { originFromHeaders, redirectDisplayHost, resourceFor } from '@/lib/mcp/oauth/config';
import { CopyField } from './copy-field';
import { revokeConnectedApp } from './actions';

import { LocalDate, Tr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';

export const metadata = { title: 'Connected apps' };

/**
 * Connected apps — the MCP connector's user-facing half: how to connect Claude,
 * and every connection this account has granted, with a Disconnect button.
 * Static chrome here, everything user-dependent below Suspense (PPR pattern,
 * see app/(dashboard)/listings/listings-results.tsx).
 */
export default function ConnectedAppsPage() {
  return (
    <section className="flex-1 p-4 lg:p-8">
      <h1 className="mb-2 text-lg font-medium text-gray-900 lg:text-2xl"><Tr>Connected apps</Tr></h1>
      <p className="mb-6 max-w-2xl text-sm text-gray-600">
        <Tr>Connect Claude (or any app that supports MCP) to your Easy Rent account to search rentals, manage your
        listings and check how they are doing — just by asking.</Tr>
      </p>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-gray-100" />}>
        <ConnectedAppsBody />
      </Suspense>
    </section>
  );
}

async function ConnectedAppsBody() {
  const user = await getUser();
  if (!user) redirect('/sign-in?redirect=/dashboard/connected-apps');
  await loadFeatureFlags();
  const enabled = isFeatureEnabled('enableMcpConnector');
  const origin = originFromHeaders(await headers());
  const grants = await listGrantsForUser(user.id);

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plug className="h-5 w-5 text-teal-700" /> <Tr>Connect Claude</Tr>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-gray-700">
          {!enabled && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
              <Tr>Connecting new apps is switched off at the moment. Existing connections are kept.</Tr>
            </p>
          )}
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              <Tr classes={{ b: 'font-semibold' }}>{'In Claude, open <b>Settings → Connectors</b> and choose <b>Add custom connector</b>.'}</Tr>
            </li>
            <li>
              <Tr classes={{ b: 'font-semibold' }}>{'Name it <b>Easy Rent</b> and paste this URL:'}</Tr>
              <CopyField value={resourceFor(origin)} />
            </li>
            <li>
              <Tr classes={{ b: 'font-semibold' }}>{'Click <b>Connect</b>, sign in to Easy Rent if asked, and approve. You choose what it may do.'}</Tr>
            </li>
          </ol>
          <p className="text-xs text-gray-500">
            <Tr>Then try: “Find me a 2-bedroom house in Nugegoda under LKR 80,000 with a generator” or “How are my listings
            doing this week?”</Tr>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle><Tr>Your connections</Tr></CardTitle>
        </CardHeader>
        <CardContent>
          {grants.length === 0 ? (
            <p className="text-sm text-gray-600"><Tr>No apps are connected to your account.</Tr></p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {grants.map((g) => {
                const firstRedirect = safeFirst(g.redirectUris);
                return (
                  <li key={g.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900">
                        {g.clientName || <Tr>Unnamed app</Tr>}
                        {firstRedirect && (
                          <span className="ml-2 text-xs font-normal text-gray-500"><Tr vars={{ host: redirectDisplayHost(firstRedirect) }}>{'via {host}'}</Tr></span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500">
                        <Tr>Can:</Tr>{' '}
                        {g.scope.split(' ').map((sc, i) => (
                          <span key={sc}>
                            {i > 0 && ', '}
                            <Tr>{scopeLabel(sc)}</Tr>
                          </span>
                        ))}
                        {' · '}
                        <Tr>Connected</Tr> <LocalDate value={g.createdAt} options={DATE_OPTS} />
                        {g.lastUsedAt && (
                          <>
                            {' · '}
                            <Tr>Last used</Tr> <LocalDate value={g.lastUsedAt} options={DATE_OPTS} />
                          </>
                        )}
                      </p>
                    </div>
                    <form action={revokeConnectedApp}>
                      <input type="hidden" name="grantId" value={g.id} />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <Unplug className="h-4 w-4" /> <Tr>Disconnect</Tr>
                      </button>
                    </form>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function scopeLabel(s: string): string {
  return s === 'read' ? msg('read') : s === 'write' ? msg('make changes') : s === 'admin' ? msg('back office') : s;
}

const DATE_OPTS: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };

function safeFirst(json: string): string | null {
  try {
    const arr = JSON.parse(json);
    return Array.isArray(arr) && typeof arr[0] === 'string' ? arr[0] : null;
  } catch {
    return null;
  }
}
