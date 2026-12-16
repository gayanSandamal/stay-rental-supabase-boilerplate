# Facebook Import Page Not Found Bugfix Design

## Overview

The Facebook importer routes were added in PR #92, but the Back Office sidebar always advertises **Imports** while the master `enableFacebookImport` flag defaults to `false`. Following that link therefore reaches the routes' intentional `notFound()` gate and looks like a missing page. Inspection confirms that `/back-office/imports`, `/back-office/imports/new`, and `/back-office/imports/[id]` exist, middleware does not block them, and each page already performs staff authorization followed by the master-flag check. Consequently, an enabled route that still returns **Page Not Found** indicates an effective-flag/snapshot or deployment mismatch, not a missing route declaration.

The fix will make the Back Office layout server-aware: authorize the staff request, load the existing TTL-cached feature-flag snapshot, and pass only the resolved `enableFacebookImport` value into a client shell that owns sidebar interactivity. The shell will include **Imports** only when that server value is true. Route and server-action guards remain independent, so hiding the link is never treated as access control. The flag-aware layout and importer pages retain `revalidate = 30`; `force-dynamic` will not be introduced.

The release also has a non-negotiable database prerequisite. Migration `0057_facebook_imports.sql` creates `post_imports`, adds `users.wa_phone_verified_at`, backfills previously verified WhatsApp identities with a bounded cutoff, and extends `audit_action`. It is already registered in `lib/db/run-all-migrations.ts`, but no deployment automation currently applies migrations. It must be applied and schema drift must pass before application traffic is promoted. Keeping `enableFacebookImport` off does not make a code-before-schema deployment safe.

## Glossary

- **Bug_Condition (C)**: A staff import route is unavailable despite an effective enabled master flag and migrated schema, a disabled importer is advertised by Back Office navigation, or importer code is promoted before migration 0057.
- **Property (P)**: Enabled, authorized importer routes and controls are reachable; disabled navigation and direct access remain concealed/rejected; deployment promotion occurs only after schema prerequisites pass.
- **Preservation**: Existing Back Office authorization, intentional disabled-state concealment, non-import navigation, valid record-not-found behavior, 30-second flag freshness policy, and independent notification rollout that must not change.
- **Effective flag snapshot**: The defaults-plus-database-overrides value returned by `loadFeatureFlags()`, cached in memory per application instance for 30 seconds.
- **Master import flag**: `enableFacebookImport`; controls importer navigation, pages, and actions and defaults to off.
- **Notification flag**: `notifyImportedOwners`; independently controls WhatsApp delivery after publish and must never enable or disable the importer itself.
- **Back Office shell**: The client component containing pathname-aware sidebar styling, mobile open/close state, and navigation rendering after the server layout has completed authorization and flag evaluation.
- **Migration 0057**: `lib/db/migrations/0057_facebook_imports.sql`, the mandatory importer and WhatsApp-verification schema migration.
- **Traffic promotion**: Making application code containing the importer serve production requests, distinct from merely building a deployment artifact.

## Bug Details

### Bug Condition

The confirmed workspace defect occurs when the default-off importer is presented in the sidebar: the user follows a real link, but the destination correctly conceals itself with `notFound()`. Enabled routes can only render when the serving request resolves the database override to `true`; therefore an enabled-looking deployment that still returns not-found must be diagnosed as a stale/incorrect effective flag, stale deployment, or environment mismatch. A separate unsafe condition occurs when code is promoted before migration 0057, because the flag does not protect schema reads elsewhere in the application.

**Formal Specification:**

```pascal
FUNCTION isBugCondition(input)
  INPUT: input of type ImportAccessScenario
  OUTPUT: boolean

  enabledRouteFailure ←
    input.kind = "route_request" AND
    input.authenticated = true AND
    input.role IN {"ops", "admin"} AND
    input.effectiveEnableFacebookImport = true AND
    input.migration0057Applied = true AND
    input.path IN {
      "/back-office/imports",
      "/back-office/imports/new",
      "/back-office/imports/{existingId}"
    } AND
    input.result = "generic_page_not_found"

  disabledDeadNavigation ←
    input.kind = "navigation_render" AND
    input.authenticated = true AND
    input.role IN {"ops", "admin"} AND
    input.effectiveEnableFacebookImport = false AND
    input.importsLinkVisible = true

  unsafePromotion ←
    input.kind = "deployment_promotion" AND
    input.includesFacebookImporter = true AND
    input.migration0057Applied = false

  RETURN enabledRouteFailure OR disabledDeadNavigation OR unsafePromotion
END FUNCTION
```

### Examples

- An authenticated operations user sees **Imports** while `enableFacebookImport` has no database override and therefore resolves to its `false` default. Clicking it yields generic **Page Not Found**. Expected: the link is absent.
- An administrator enables `enableFacebookImport`, refreshes Back Office, and opens `/back-office/imports`. Expected: the list heading and **Import a post** control render; generic not-found is not returned.
- An operations user opens `/back-office/imports/new`, creates a draft, and follows its positive ID to `/back-office/imports/42`. Expected: the create and review workflows render when record 42 exists.
- An authorized user requests `/back-office/imports/not-a-number`, `/back-office/imports/0`, or a positive ID with no record. Expected: generic **Page Not Found** remains correct even while the feature is enabled.
- A release promotes importer code before `post_imports`, `users.wa_phone_verified_at`, and the importer audit enum values exist. Expected: promotion is blocked; leaving the feature flag off is not accepted as mitigation.
- `enableFacebookImport=true` and `notifyImportedOwners=false`. Expected: staff can create/review/publish an import, while owner WhatsApp delivery remains a dry run.

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Anonymous users continue to be redirected to sign-in before importer availability is disclosed.
- Authenticated roles other than `ops` and `admin` continue to be redirected away from Back Office pages, and importer actions continue to reject them without side effects.
- With `enableFacebookImport=false`, every importer page continues to call generic not-found and every callable importer action rejects before database, network, storage, audit, or publish mutations.
- Invalid, non-positive, and missing review IDs continue to return generic not-found when the feature is enabled.
- Every non-import Back Office navigation item and route remains unchanged; only the conditional presence of **Imports** varies.
- Importer pages and the flag-aware layout retain `revalidate = 30` and do not opt into `force-dynamic` for flag freshness.
- `notifyImportedOwners` remains independent: it controls message transport only after a permitted publish and never overrides `enableFacebookImport`.
- Existing import status transitions, audit records, list filters, and notification outcomes remain unchanged.

**Scope:**
All scenarios outside the bug condition remain unaffected, including:
- Non-import Back Office navigation and page behavior
- Direct disabled-feature requests and action invocations
- Anonymous and non-staff authorization outcomes
- Invalid or absent import record handling
- Import publishing with either notification-flag value
- Existing feature-flag defaults, database overrides, and per-instance 30-second TTL semantics

**Expected-Behavior Specification:**

```pascal
FUNCTION expectedBehavior(result)
  INPUT: result of type ImportAccessResult
  OUTPUT: boolean

  IF result.kind = "enabled_route" THEN
    RETURN result.authorized = true AND
           result.requestedWorkflowRendered = true AND
           result.genericPageNotFound = false
  ELSE IF result.kind = "navigation" THEN
    RETURN result.importsLinkVisible = result.effectiveEnableFacebookImport
  ELSE IF result.kind = "disabled_route" THEN
    RETURN result.genericPageNotFound = true
  ELSE IF result.kind = "disabled_action" THEN
    RETURN result.rejected = true AND result.sideEffectCount = 0
  ELSE IF result.kind = "deployment" THEN
    RETURN result.trafficPromoted =
           (result.migration0057Applied AND result.schemaDriftCheckPassed)
  ELSE IF result.kind = "notification" THEN
    RETURN result.importAllowed = result.effectiveEnableFacebookImport AND
           result.whatsAppSent =
             (result.effectiveEnableFacebookImport AND
              result.notifyImportedOwners AND
              result.transportConfigured)
  END IF

  RETURN true
END FUNCTION
```

## Hypothesized Root Cause

1. **Confirmed navigation/flag mismatch**: `app/(dashboard)/back-office/layout.tsx` is a client component with a static `navItems` array containing **Imports** unconditionally.
   - `enableFacebookImport` defaults to `false` in `lib/feature-flags.ts`.
   - The import pages intentionally call `notFound()` when that resolved flag is false.
   - The sidebar currently cannot call the server-only `loadFeatureFlags()` and must not use the public feature-flag API because this flag is marked non-public.

2. **Effective-flag or environment mismatch for reported enabled failures**: No missing route or middleware denial was found.
   - All three routes exist and use `requireBackOfficeAccess()`, `loadFeatureFlags()`, then `isFeatureEnabled('enableFacebookImport')`.
   - If a route returns not-found, the request evaluated the master flag as false or the requested review record was invalid/missing.
   - Possible causes include an absent override in the deployed database, a request reaching an instance whose 30-second snapshot has not refreshed, toggling a different environment, or testing a stale deployment.

3. **Layout persistence/cache coordination**: Next layouts persist across client navigation, so a client shell cannot independently discover a private server flag.
   - A server layout must supply the resolved value.
   - The existing settings manager already invokes `router.refresh()` after a successful flag update, and `setFeatureFlag()` force-refreshes the receiving instance's snapshot.
   - Invalidating the `/back-office` layout after changing the master flag ensures the toggling administrator receives the new server prop on refresh; other instances continue to converge through the established 30-second TTL.

4. **Unsafe deployment sequencing**: Application deployment does not run migrations automatically.
   - Migration 0057 is registered, but `pnpm build` does not apply it and Vercel has no migration build command.
   - Drizzle can select schema-declared columns in unrelated authenticated reads, including `users.wa_phone_verified_at`; therefore the master importer flag cannot isolate an unmigrated database.
   - Migration-runner success alone is insufficient because the runner tolerates some already-exists failures; `pnpm db:check-drift` is the release proof.

5. **Defense-in-depth action boundary**: Mutating actions call `requireStaff()` before work, but all exports from a `'use server'` module must be treated as remotely callable.
   - The advisory `findExistingImport` helper currently queries directly and should either be made non-exported/non-action code or receive the same staff/master-flag guard before database access.
   - This does not explain the page-not-found symptom, but closing the boundary is required to preserve disabled-feature rejection consistently.

## Correctness Properties

Property 1: Bug Condition - Facebook Import Availability and Safe Promotion

_For any_ scenario where the bug condition holds, the fixed system SHALL render the requested list, create, or existing-record review workflow for authenticated `ops`/`admin` users when the effective master flag is true; SHALL omit the Imports link when that flag is false; and SHALL prevent application traffic promotion until migration 0057 is applied and schema drift verification succeeds.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6**

Property 2: Preservation - Authorization, Concealment, Caching, and Independent Notification

_For any_ scenario where the bug condition does NOT hold, the fixed system SHALL produce the same externally observable result as the original system, preserving anonymous and role authorization, disabled route concealment, action rejection without side effects, valid not-found responses, non-import Back Office behavior, `revalidate = 30` flag freshness, and the independent `notifyImportedOwners` transport decision.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9**

## Fix Implementation

### Affected Components

- `app/(dashboard)/back-office/layout.tsx`: change from the interactive client layout to a server boundary that performs Back Office authorization, loads the effective flag snapshot, exports `revalidate = 30`, and passes `showImports` to the shell.
- `app/(dashboard)/back-office/back-office-shell.tsx` (new): contain the existing `usePathname`, mounted state, mobile sidebar state, and rendering; conditionally insert the Imports nav item from the server prop.
- `app/(dashboard)/back-office/imports/page.tsx`, `new/page.tsx`, and `[id]/page.tsx`: retain independent staff and master-flag guards and `revalidate = 30`; use the snapshot returned from `loadFeatureFlags()` for deterministic per-request evaluation before import queries.
- `app/(dashboard)/back-office/imports/actions.ts`: retain staff/master checks as the first operation for every mutation; ensure no exported server action or advisory query bypasses that boundary.
- `app/api/back-office/feature-flags/route.ts`: after a successful `enableFacebookImport` update, invalidate the Back Office layout path so the existing client `router.refresh()` obtains the new server-computed navigation prop.
- `lib/feature-flags-store.ts`: no policy change; continue using the 30-second per-instance cache and returned resolved snapshot.
- `lib/imports/notify.ts`: no implementation change; preserve `notifyImportedOwners` as the sole WhatsApp-delivery switch.
- `lib/db/migrations/0057_facebook_imports.sql`, `lib/db/run-all-migrations.ts`, and `scripts/check-schema-drift.ts`: no new schema change; represent their execution and verification as release gates.
- Importer unit/integration/E2E tests and deployment checklist/runbook: add coverage for the route/flag/role matrix and explicit migration-before-promotion sequence.

### Changes Required

1. **Create a server/client layout boundary**
   - In the server layout, call `requireBackOfficeAccess()` before rendering navigation so anonymous and non-staff users never receive the sidebar.
   - Then call `const flags = await loadFeatureFlags()` and derive `showImports` from `flags.enableFacebookImport`, rather than reading the mutable global snapshot after another asynchronous boundary.
   - Export `revalidate = 30`; do not export `dynamic = 'force-dynamic'` and do not fetch the private flag from the browser.
   - Pass only `showImports` and `children` to the client shell. The shell keeps all current interaction and styling behavior and filters/inserts only the Imports item.

2. **Keep route gates authoritative**
   - Each list/new/review page continues to authorize first, load the flag snapshot second, and call `notFound()` before importer database reads when disabled.
   - Enabled list/new routes render normally; enabled review routes validate a positive numeric ID and record existence before rendering.
   - Navigation visibility is a usability correction, not a replacement for route authorization or concealment.

3. **Keep server actions authoritative and side-effect free on denial**
   - Every callable action checks authenticated `admin`/`ops` and the master flag before URL resolution, storage ingestion, database reads/writes, audit logging, publishing, messaging, revalidation, or redirect-driven workflow effects.
   - Make `findExistingImport` an internal helper outside the server-action export surface, or apply the same guard if it remains callable.
   - Keep disabled-action errors generic enough not to expose import data, and verify zero downstream calls.

4. **Coordinate flag updates with layout refresh**
   - Preserve `setFeatureFlag()`'s forced refresh of the local instance and the settings manager's `router.refresh()`.
   - Invalidate `/back-office` at the layout scope when `enableFacebookImport` changes so the refresh recomputes `showImports`.
   - Other instances remain governed by `CACHE_TTL_MS = 30_000`; a subsequent server render after their snapshot expires reflects the change. No polling or force-dynamic rendering is introduced.

5. **Preserve independent notification rollout**
   - The layout, page guards, and action guards consult only `enableFacebookImport`.
   - `notifyImportedOwners` is consulted only in `notifyImportedOwner()` after a permitted import publish.
   - Do not combine the flags with OR/AND logic for route availability. Master false always blocks the importer; master true permits the importer regardless of notification state.

6. **Make migration ordering a release gate**
   - Before production promotion, point `DATABASE_URL` at the production Supabase transaction pooler and run `pnpm db:migrate-all`.
   - Run `pnpm db:check-drift` against the same database and require a zero exit status proving `post_imports`, `users.wa_phone_verified_at`, and all schema-declared enum values/columns required by the code are present.
   - Record both command results in the release/PR deployment evidence. Do not rely on build success, migration-runner “Done”, or the disabled feature flag.
   - Only after drift passes may importer code receive traffic; enable `enableFacebookImport` after route smoke tests. `notifyImportedOwners` remains off until its separate messaging rollout is approved.

## Testing Strategy

### Validation Approach

Testing follows two phases. First, tests run against the unfixed navigation to surface the confirmed disabled-link counterexample and verify whether a true effective flag can reproduce the reported route failure. If enabled routes already pass, that result refutes a route-registration hypothesis and confirms the operational flag/environment diagnosis. Second, tests verify the conditional navigation/server snapshot fix while preserving all denial, caching, migration, and notification behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples on unfixed code and distinguish a static route defect from an effective-flag or deployment mismatch.

**Test Plan**: Use controlled feature snapshots and mocked staff identities to render the Back Office layout and importer routes. Run against an environment where migration 0057 has been applied. Record the resolved flag value and deployment identifier with each route result.

**Test Cases**:
1. **Disabled Dead Link**: Resolve `enableFacebookImport=false`, render Back Office, and observe that the unfixed sidebar still contains `/back-office/imports` while direct access returns not-found.
2. **Enabled Route Probe**: Resolve the master flag to true and request list/new/existing-ID routes as both `ops` and `admin`; determine whether any still returns not-found.
3. **Snapshot Convergence Probe**: Toggle false→true, test immediately on the updating instance and again after 30 seconds on another instance, recording effective values.
4. **Unmigrated Deployment Probe**: Against an isolated disposable database missing 0057, run schema drift and confirm promotion would be rejected; do not test this destructively against production.

**Expected Counterexamples**:
- The unfixed client layout displays Imports while the effective master flag is false.
- If true-flag routes render successfully, no enabled route counterexample exists in current source; the production symptom is attributable to effective configuration, stale deployment/snapshot, or environment mismatch.
- Schema drift reports missing importer/WhatsApp verification artifacts before migration 0057.

### Fix Checking

**Goal**: Verify all bug-condition scenarios produce the intended result.

**Pseudocode:**

```pascal
FOR ALL input WHERE isBugCondition(input) DO
  result ← fixedSystem(input)
  ASSERT expectedBehavior(result)
END FOR
```

Verify the full cross-product of staff role (`ops`, `admin`), master flag (`false`, `true`), route (list, new, existing review), and notification flag (`false`, `true`). For navigation, assert visibility equals only the master flag. For enabled routes, assert page-specific content and controls. For deployment, assert promotion remains blocked until migration and drift checks both pass.

### Preservation Checking

**Goal**: Verify all non-bug-condition scenarios retain their original behavior.

**Pseudocode:**

```pascal
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT originalSystem(input) = fixedSystem(input)
END FOR
```

**Testing Approach**: Property-based generation is recommended for role, flag, path, ID, and action combinations. Compare externally observable outcomes and side-effect traces, not internal function calls. Denied scenarios must show no database mutation, fetch, storage, audit, publish, or WhatsApp invocation.

**Test Cases**:
1. **Authorization Preservation**: Anonymous users still redirect to sign-in; tenant/landlord roles still redirect away on pages and receive action rejection.
2. **Disabled Concealment Preservation**: All direct import routes return generic not-found and all actions reject with zero side effects when master is false.
3. **Review Not-Found Preservation**: Malformed, non-positive, and absent IDs remain not-found with master true.
4. **Navigation Preservation**: Every existing non-import nav item, href, label, active style, and mobile close behavior is unchanged for both flag values.
5. **Notification Independence Preservation**: Exercise all four master/notification combinations; only master true permits actions, and only notification true with required transport setup attempts WhatsApp delivery.
6. **Cache Policy Preservation**: Assert flag-aware importer segments export `revalidate = 30`, do not export `force-dynamic`, and reflect a changed snapshot on the next qualifying server refresh within the established TTL.

### Unit Tests

- Test a pure navigation-item builder or shell rendering with `showImports=false/true`; assert all non-import items are identical and Imports appears exactly once only when true.
- Test the server layout with mocked `requireBackOfficeAccess()` and `loadFeatureFlags()`; assert authorization occurs before flag-derived navigation is rendered and that the returned snapshot controls the prop.
- Test each page guard across anonymous, non-staff, disabled staff, enabled staff, invalid ID, missing ID, and existing ID cases; assert importer queries do not run before authorization/flag acceptance.
- Test every exported importer action with generated role/flag combinations and side-effect spies; denied calls produce zero mutations/network/storage/audit/message calls.
- Test `notifyImportedOwner()` with `notifyImportedOwners=false/true`; false yields `dry_run` without transport while route/action availability remains governed solely by the master flag.
- Add static policy checks for `revalidate = 30` and absence of importer/layout `force-dynamic` declarations.

### Property-Based Tests

- Generate `(role, authenticated, enableFacebookImport, routeKind, recordState)` and verify route results follow authorization first, master concealment second, and valid-record rendering last.
- Generate `(enableFacebookImport, notifyImportedOwners, transportConfigured)` and verify importer availability equals the master flag while WhatsApp attempts require the independent notification flag and transport prerequisites.
- Generate malformed, boundary, and positive import identifiers; enabled authorized review renders only for an existing positive numeric record.
- Generate Back Office navigation states and verify toggling the master flag changes only the Imports entry.
- Generate importer action names and denied access states; verify all side-effect traces remain empty.

### Integration Tests

- With migration 0057 applied and seeded staff/import records, verify list, create, and review routes render for both `ops` and `admin` when enabled.
- Toggle the master flag through the authenticated Back Office API, follow the existing `router.refresh()` flow, and verify sidebar plus direct-route behavior switch together without a force-dynamic segment.
- Verify false→true and true→false convergence on a second application instance within the 30-second TTL on the next server request.
- Verify disabled direct POST/action invocations cannot create, update, publish, discard, upload, audit, or notify.
- Publish with master enabled and notification disabled; verify listing/import state completes, outcome is `dry_run`, and no WhatsApp transport call occurs. Then test notification enabled separately.
- Run `pnpm db:migrate-all` twice against an isolated representative database to confirm replay safety, then run `pnpm db:check-drift`; promotion tests pass only after both schema checks succeed.
- Perform a post-migration, pre-notification production smoke sequence: flag off (no nav/direct not-found), flag on (nav plus list/new/review reachable), flag off again if rollout is not yet approved.