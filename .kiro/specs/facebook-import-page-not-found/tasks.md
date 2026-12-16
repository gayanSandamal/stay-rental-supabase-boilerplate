# Implementation Plan

- [ ] 1. Write and run the bug-condition exploration test and environment probes before changing application code
  - **Property 1: Bug Condition** - Facebook Import Availability and Safe Promotion
  - **CRITICAL**: Write the deterministic property-based matrix first and run it against the unfixed code. The disabled-navigation case MUST FAIL because that counterexample confirms the known defect; do not fix the test or application code during this task.
  - In `tests/unit/facebook-import-availability.test.ts`, generate the relevant Cartesian cases from `isBugCondition(input)`: authenticated role in `ops | admin`, effective `enableFacebookImport` in `false | true`, route in list/new/existing-review, notification flag in `false | true`, and migration/drift readiness.
  - Assert `expectedBehavior(result)`: navigation visibility equals only the effective master flag; enabled, migrated staff routes render the requested workflow without generic not-found; and traffic promotion is allowed only when migration 0057 is applied and schema drift passes.
  - Scope the reproducible unfixed counterexample to `effectiveEnableFacebookImport=false` with either staff role: the Back Office layout advertises `/back-office/imports` while direct access intentionally returns generic not-found. Record the smallest counterexample and test output.
  - Add a callable-export boundary probe for `app/(dashboard)/back-office/imports/actions.ts`; document whether the exported advisory `findExistingImport` can reach importer data without the staff/master guard. Treat any bypass as a defense-in-depth counterexample to close during implementation, not as permission to weaken page or action guards.
  - Add `e2e/facebook-import.spec.ts` probes against an environment where migration 0057 is confirmed applied. For both `ops` and `admin`, force or seed the resolved master flag to true and request `/back-office/imports`, `/back-office/imports/new`, and an existing positive-ID review route; capture the effective flag, database/environment identity, deployment identifier, requested URL, record ID, and result.
  - Interpret enabled-route results explicitly: if all three workflows render, record that route declarations and middleware are not the cause and investigate the reported deployment for an absent database override, wrong environment, stale deployment, stale per-instance snapshot, or missing review record. If a controlled true snapshot still returns not-found, isolate whether the page used a different snapshot before changing route code.
  - Probe false→true snapshot convergence on the updating instance immediately and on a second instance after the 30-second TTL; record effective values and timestamps so a cache delay is not misclassified as a missing route.
  - Against an isolated disposable database that intentionally lacks 0057, run `DATABASE_URL=<isolated-unmigrated-url> pnpm db:check-drift` and require a non-zero result. Never run this destructive setup against production. Record the missing `post_imports`, `users.wa_phone_verified_at`, and schema enum/column prerequisites as a blocked-promotion counterexample.
  - Run focused checks: `pnpm test:unit -- tests/unit/facebook-import-availability.test.ts` and, when the controlled migrated environment is available, `pnpm test:e2e -- e2e/facebook-import.spec.ts`.
  - **EXPECTED OUTCOME**: the unfixed property suite fails on the unconditional Imports link (and any confirmed advisory export bypass), while enabled route probes may pass and thereby identify a deployment/configuration mismatch rather than a route-registration defect.
  - Mark complete only after the test/probes are written, run on unfixed code, and their counterexamples or diagnostic passes are documented.
  - _Bug_Condition: `isBugCondition(input)` from design—enabled migrated staff route failure, disabled dead navigation, or promotion before migration 0057_
  - _Expected_Behavior: `expectedBehavior(result)` from design—requested workflow renders, navigation follows the master flag, and promotion requires migration plus drift success_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

- [ ] 2. Write and run preservation property tests on the unfixed baseline
  - **Property 2: Preservation** - Authorization, Concealment, Caching, and Independent Notification
  - **IMPORTANT**: Follow observation-first methodology. Exercise non-bug-condition scenarios on the unfixed code, record externally observable outputs and side-effect traces, then encode those observations without copying implementation details.
  - In `tests/unit/facebook-import-preservation.test.ts`, use deterministic generated combinations for authentication, role, master flag, notification flag, route kind, record state/ID, and importer action. No new property-testing dependency is required; enumerate or generate the finite domains with Vitest.
  - Observe and preserve authorization precedence: anonymous page requests redirect to sign-in; authenticated roles other than `ops`/`admin` are denied Back Office pages and actions; neither case reveals importer data or triggers importer side effects.
  - Observe and preserve disabled concealment: with `enableFacebookImport=false`, list/new/review routes return generic not-found and callable importer mutations reject before URL resolution, storage ingestion, importer reads/writes, audit, publish, messaging, revalidation, or redirect-driven workflow effects. Assert an empty downstream side-effect trace.
  - Observe and preserve review routing: with the master flag true and authorized staff, malformed, non-finite, non-positive, and missing import IDs return generic not-found; only an existing positive numeric record can render review.
  - Snapshot every existing non-import Back Office navigation item, href, label, order, active styling, mobile close behavior, overlay behavior, and mounted fallback. Verify the baseline passes for both prospective `showImports` states when Imports itself is excluded from the comparison.
  - Generate the four master/notification flag combinations and transport configured/unconfigured states. Preserve that importer availability equals `enableFacebookImport`, while WhatsApp delivery requires an allowed publish, `notifyImportedOwners=true`, and configured transport; master true plus notification false remains an allowed `dry_run` with no transport call.
  - Add static policy assertions that the flag-aware layout and importer page segments use `revalidate = 30`, do not export `dynamic = 'force-dynamic'`, and do not expose the private master flag through a browser/public-flags fetch.
  - Preserve existing import status transitions, audit outcomes, list filters, non-import routes, and notification outcomes in focused unit/integration fixtures.
  - Run `pnpm test:unit -- tests/unit/facebook-import-preservation.test.ts`.
  - **EXPECTED OUTCOME**: all preservation properties PASS on unfixed code. If a case fails because it is actually part of the known bug or advisory export gap, move it to task 1's documented exploration scope rather than redefining baseline behavior.
  - Mark complete only after the observations are recorded and the preservation suite passes before implementation.
  - _Preservation: `FOR ALL input WHERE NOT isBugCondition(input), originalSystem(input) = fixedSystem(input)` from design_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

- [ ] 3. Fix Facebook importer discovery, authoritative access, refresh, and release safety

  - [ ] 3.1 Extract the interactive Back Office client shell without changing existing sidebar behavior
    - Create `app/(dashboard)/back-office/back-office-shell.tsx` as a client component containing the current `usePathname`, mounted fallback, mobile open/close state, overlay, styles, ordering, and active-link behavior.
    - Accept only `showImports: boolean` and `children`; insert the existing Imports item exactly once in its current position when true and omit it when false. Keep every non-import item byte-for-byte equivalent in label, href, icon, order, and interaction where practical.
    - Keep private feature evaluation out of the browser: do not call the public feature-flags API and do not infer availability from `notifyImportedOwners`.
    - Add focused shell/navigation assertions to the property suites from tasks 1 and 2.
    - _Bug_Condition: disabled dead navigation where `effectiveEnableFacebookImport=false AND importsLinkVisible=true`_
    - _Expected_Behavior: `result.importsLinkVisible = result.effectiveEnableFacebookImport`_
    - _Preservation: non-import navigation, active styling, mounted fallback, and mobile sidebar behavior from design_
    - _Requirements: 2.3, 3.8, 3.9_

  - [ ] 3.2 Convert the Back Office layout into the server authorization and feature-snapshot boundary
    - Update `app/(dashboard)/back-office/layout.tsx` to remain server-only: export `revalidate = 30`, call `requireBackOfficeAccess()` before rendering navigation, then call `const flags = await loadFeatureFlags()` and derive `showImports` directly from `flags.enableFacebookImport`.
    - Pass only the resolved boolean and children to `BackOfficeShell`; do not read the mutable global snapshot after another asynchronous boundary, introduce `force-dynamic`, or serialize unrelated/private flags to the client.
    - Test that anonymous and non-staff outcomes occur before sidebar disclosure, both staff roles receive the shell, and the exact returned snapshot controls the Imports prop.
    - _Bug_Condition: disabled dead navigation and stale/incorrect effective snapshot diagnosis from design_
    - _Expected_Behavior: master-flag state controls navigation and is refreshed within the established 30-second policy_
    - _Preservation: Back Office authorization and `revalidate = 30` caching from design_
    - _Requirements: 2.3, 2.5, 3.3, 3.4, 3.8, 3.9_

  - [ ] 3.3 Keep list, create, and review page guards authoritative and snapshot-consistent
    - In each importer page, preserve the order: `requireBackOfficeAccess()` first, one `loadFeatureFlags()` call second, direct evaluation of the returned `enableFacebookImport` snapshot third, and `notFound()` before importer queries when disabled.
    - Retain `revalidate = 30` on list/new/review segments and do not add `force-dynamic`.
    - Preserve enabled review validation so malformed, non-finite, non-positive, and nonexistent IDs remain not-found while existing positive IDs render.
    - Add focused role × master flag × route × record-state coverage for both `ops` and `admin`, asserting importer queries never precede successful authorization and master-gate acceptance.
    - _Bug_Condition: enabled staff requests to list/new/existing review that return generic not-found despite a true effective snapshot and migrated schema_
    - _Expected_Behavior: `expectedBehavior(result.kind = "enabled_route")` from design_
    - _Preservation: disabled concealment and invalid/missing review record behavior from design_
    - _Requirements: 2.1, 2.2, 2.5, 3.1, 3.3, 3.4, 3.7, 3.8_

  - [ ] 3.4 Close every importer server-action boundary before any importer or external side effect
    - Inventory every export in `app/(dashboard)/back-office/imports/actions.ts`; make the advisory `findExistingImport` an internal helper outside the `'use server'` export surface, or apply the same staff/master guard if it must remain remotely callable.
    - Ensure each remotely callable action authenticates `admin`/`ops`, loads and evaluates the authoritative master snapshot, and rejects before URL resolution, storage, importer database access/mutation, audit, publish, notification, revalidation, or workflow redirect effects.
    - Keep denial errors generic and preserve successful action behavior, import status transitions, audit records, list filters, and publish results.
    - Generate action-name × authentication/role × master-flag cases and assert zero downstream calls for every denied combination.
    - _Bug_Condition: callable importer functionality exposed while the master feature is disabled or staff access is absent_
    - _Expected_Behavior: disabled actions reject with `sideEffectCount = 0`; enabled staff actions remain available_
    - _Preservation: staff authorization, disabled action rejection, and existing successful action behavior from design_
    - _Requirements: 2.1, 2.2, 3.2, 3.4, 3.6_

  - [ ] 3.5 Invalidate the persistent Back Office layout when the master flag changes
    - In `app/api/back-office/feature-flags/route.ts`, after a successful `enableFacebookImport` update, invalidate `/back-office` at layout scope so the settings manager's existing `router.refresh()` receives a recomputed server `showImports` prop.
    - Do not invalidate the Back Office layout for unrelated flag updates. Preserve `setFeatureFlag()` local-instance refresh behavior and the 30-second per-instance TTL for other instances; add no polling and no force-dynamic rendering.
    - Test false→true and true→false API updates, exact invalidation arguments/count, no invalidation on validation/auth/write failure, and no Back Office invalidation for other flags.
    - _Bug_Condition: persistent layout retaining navigation derived from an obsolete master-flag snapshot_
    - _Expected_Behavior: route and navigation availability reflect the new state within the intended refresh window_
    - _Preservation: `CACHE_TTL_MS = 30_000`, local refresh behavior, and unrelated flag updates from design_
    - _Requirements: 2.3, 2.5, 3.8, 3.9_

  - [ ] 3.6 Preserve notification independence across navigation, guards, publish, and transport
    - Confirm layout/page/action availability consults only `enableFacebookImport`; do not combine it with `notifyImportedOwners` using OR or AND logic.
    - Keep `notifyImportedOwners` evaluation inside the permitted publish notification path. Master true plus notification false must complete the authorized import with `dry_run` and no WhatsApp transport; notification true must never bypass a false master flag.
    - Run the generated master flag × notification flag × transport configuration matrix and assert both availability and transport outcomes.
    - _Bug_Condition: importer availability incorrectly coupled to the owner-notification rollout_
    - _Expected_Behavior: import availability equals the master flag; WhatsApp send additionally requires notification enabled and transport configured_
    - _Preservation: independent owner-notification behavior and existing publish outcomes from design_
    - _Requirements: 2.6, 3.5, 3.6_

  - [ ] 3.7 Add explicit migration 0057 and schema-drift release gates
    - Update the release checklist/runbook or deployment workflow to require `DATABASE_URL=<target-transaction-pooler-url> pnpm db:migrate-all` before application traffic promotion, followed against the same target by `DATABASE_URL=<target-transaction-pooler-url> pnpm db:check-drift` with a required zero exit status.
    - Name `lib/db/migrations/0057_facebook_imports.sql` explicitly and require evidence for `post_imports`, `users.wa_phone_verified_at`, and importer-required enum values/columns. Confirm it remains registered in `lib/db/run-all-migrations.ts`; do not create another migration for this bugfix.
    - Against an isolated representative database, run migration-all twice to validate replay safety, then run drift. Treat build success, migration-runner “Done”, or `enableFacebookImport=false` as insufficient promotion evidence.
    - Record command outputs and target environment identity in PR/release evidence; block traffic until both gates pass. Keep `notifyImportedOwners` off until its separate rollout approval.
    - _Bug_Condition: importer application traffic promoted while `migration0057Applied=false` or drift is unresolved_
    - _Expected_Behavior: `trafficPromoted = migration0057Applied AND schemaDriftCheckPassed`_
    - _Preservation: default-off feature rollout and independent notification rollout from design_
    - _Requirements: 1.4, 2.4, 2.6, 3.5, 3.6_

  - [ ] 3.8 Verify the bug-condition exploration property now passes
    - **Property 1: Expected Behavior** - Facebook Import Availability and Safe Promotion
    - **IMPORTANT**: Re-run the SAME property suite and probes from task 1; do not replace the original counterexample with a new test.
    - Verify both staff roles see Imports exactly when the effective master flag is true; list/new/existing-review workflows render when true and migrated; false direct routes remain concealed; and promotion remains blocked until migration plus drift both pass.
    - Re-run the controlled enabled-route/deployment probes and compare effective flag, environment, deployment, and record evidence with the pre-fix observations. Do not claim an application fix for any unresolved environment mismatch.
    - Run `pnpm test:unit -- tests/unit/facebook-import-availability.test.ts` and, where configured, `pnpm test:e2e -- e2e/facebook-import.spec.ts`.
    - **EXPECTED OUTCOME**: the task 1 property PASSES, confirming the known dead-link and action-boundary counterexamples are resolved and enabled route failures are either fixed or diagnosed with concrete deployment evidence.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [ ] 3.9 Verify all preservation properties still pass
    - **Property 2: Preservation** - Authorization, Concealment, Caching, and Independent Notification
    - **IMPORTANT**: Re-run the SAME observation-based property suite from task 2; do not write replacement tests after seeing implementation results.
    - Confirm anonymous/non-staff authorization, disabled route/action denial with zero side effects, invalid/missing review not-found, all non-import navigation behavior, 30-second caching, successful import workflows, and notification outcomes match the recorded baseline.
    - Run `pnpm test:unit -- tests/unit/facebook-import-preservation.test.ts`.
    - **EXPECTED OUTCOME**: all task 2 properties remain passing with no externally observable regressions outside the bug condition.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

- [ ] 4. Checkpoint - validate application behavior and release readiness
  - Run focused bugfix tests: `pnpm test:unit -- tests/unit/facebook-import-availability.test.ts tests/unit/facebook-import-preservation.test.ts`.
  - Run the complete unit suite: `pnpm test:unit`.
  - Run focused browser coverage against a migrated test environment: `pnpm test:e2e -- e2e/facebook-import.spec.ts`.
  - Run static/build validation: `pnpm exec tsc --noEmit` and `pnpm build`.
  - On an isolated representative database, run `DATABASE_URL=<isolated-test-url> pnpm db:migrate-all` twice and `DATABASE_URL=<isolated-test-url> pnpm db:check-drift`; require all final commands to exit zero.
  - Complete the release smoke matrix in the target environment: flag off → no Imports nav and direct generic not-found; flag on → nav plus list/new/existing-review reachable for `ops` and `admin`; notification off → publish dry run/no transport; then return the master flag off if rollout approval is pending.
  - Attach migration, drift, effective-flag, target-environment, deployment-identifier, route, and TTL-convergence evidence. Do not promote traffic or enable owner notifications if any gate is unresolved; ask the user about any unexpected result.

## Requirement Traceability

| Requirement | Covered by tasks |
|---|---|
| 1.1 Enabled list route defect | 1, 3.3, 3.8, 4 |
| 1.2 Enabled create/review route defect | 1, 3.3, 3.8, 4 |
| 1.3 Disabled dead navigation | 1, 3.1, 3.2, 3.5, 3.8, 4 |
| 1.4 Unsafe code-before-schema promotion | 1, 3.7, 3.8, 4 |
| 2.1 Enabled list page and controls | 1, 3.3, 3.4, 3.8, 4 |
| 2.2 Enabled create/review workflows | 1, 3.3, 3.4, 3.8, 4 |
| 2.3 Navigation follows master flag | 1, 3.1, 3.2, 3.5, 3.8, 4 |
| 2.4 Migration 0057 before traffic | 1, 3.7, 3.8, 4 |
| 2.5 Flag change visible within refresh policy | 1, 3.2, 3.3, 3.5, 3.8, 4 |
| 2.6 Import allowed with notifications off | 1, 3.6, 3.7, 3.8, 4 |
| 3.1 Disabled direct routes concealed | 2, 3.3, 3.9, 4 |
| 3.2 Disabled actions reject without effects | 2, 3.4, 3.9, 4 |
| 3.3 Anonymous users redirect to sign-in | 2, 3.2, 3.3, 3.9, 4 |
| 3.4 Non-staff access denied | 2, 3.2, 3.3, 3.4, 3.9, 4 |
| 3.5 Notification off preserves import access | 2, 3.6, 3.7, 3.9, 4 |
| 3.6 Notification flag cannot override master | 2, 3.4, 3.6, 3.7, 3.9, 4 |
| 3.7 Invalid/missing review ID remains not-found | 2, 3.3, 3.9, 4 |
| 3.8 Preserve `revalidate = 30` and avoid force-dynamic | 2, 3.1, 3.2, 3.3, 3.5, 3.9, 4 |
| 3.9 Preserve non-import Back Office behavior | 2, 3.1, 3.2, 3.5, 3.9, 4 |
