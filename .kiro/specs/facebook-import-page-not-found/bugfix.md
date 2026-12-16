# Bugfix Requirements Document

## Introduction

Back Office users report that navigating to **Back Office → Imports** after the Facebook importer release displays the application's generic **Page Not Found** screen instead of the import workflow. The fix must make every valid importer route reachable for authorized operations and administrator users when the master import flag is enabled, without weakening the intentional default-off rollout, staff-only access, migration safety, or the independent owner-notification control.

## Bug Analysis

### Current Behavior (Defect)

The reported regression makes an enabled importer indistinguishable from an intentionally disabled or nonexistent feature. The current navigation also advertises the importer while its default-off gate intentionally makes the destination unavailable.

1.1 WHEN an authenticated `ops` or `admin` user requests `/back-office/imports` after `enableFacebookImport` is effectively enabled and the importer database prerequisites are present THEN the system displays the generic **Page Not Found** screen instead of the Imports page

1.2 WHEN an authenticated `ops` or `admin` user requests `/back-office/imports/new` or a valid `/back-office/imports/{id}` review route after `enableFacebookImport` is effectively enabled and the importer database prerequisites are present THEN the system can display the generic **Page Not Found** screen instead of the requested importer workflow

1.3 WHEN `enableFacebookImport` is disabled THEN the system displays an **Imports** navigation link even though following that link intentionally resolves to **Page Not Found**

1.4 WHEN application code containing the importer is promoted before its required database migration THEN the system can fail authenticated database reads regardless of `enableFacebookImport`, so the feature flag does not make that deployment order safe

The bug condition is:

```pascal
FUNCTION isBugCondition(X)
  INPUT: X of type ImportAccessScenario
  OUTPUT: boolean

  enabledStaffRouteFailure ←
    X.kind = "route_request" AND
    X.authenticated = true AND
    X.role IN {"ops", "admin"} AND
    X.effectiveEnableFacebookImport = true AND
    X.migration0057Applied = true AND
    (
      X.path = "/back-office/imports" OR
      X.path = "/back-office/imports/new" OR
      (X.path MATCHES "/back-office/imports/{id}" AND X.importRecordExists = true)
    )

  disabledDeadNavigation ←
    X.kind = "navigation_render" AND
    X.authenticated = true AND
    X.role IN {"ops", "admin"} AND
    X.effectiveEnableFacebookImport = false AND
    X.importsLinkVisible = true

  unsafeDeploymentOrder ←
    X.kind = "deployment_promotion" AND
    X.includesFacebookImporter = true AND
    X.migration0057Applied = false

  RETURN enabledStaffRouteFailure OR disabledDeadNavigation OR unsafeDeploymentOrder
END FUNCTION
```

### Expected Behavior (Correct)

The importer must have a real, reachable route contract when enabled, while disabled access remains intentionally concealed and unavailable.

2.1 WHEN an authenticated `ops` or `admin` user requests `/back-office/imports` after `enableFacebookImport` is effectively enabled and the importer database prerequisites are present THEN the system SHALL render the Imports list page and its authorized import controls instead of the generic **Page Not Found** screen

2.2 WHEN an authenticated `ops` or `admin` user requests `/back-office/imports/new` or an existing `/back-office/imports/{id}` review route after `enableFacebookImport` is effectively enabled and the importer database prerequisites are present THEN the system SHALL render the corresponding create or review workflow instead of the generic **Page Not Found** screen

2.3 WHEN `enableFacebookImport` is enabled THEN the system SHALL expose the **Imports** Back Office navigation link to authenticated `ops` and `admin` users, and WHEN the flag is disabled THEN the system SHALL omit that link so the navigation does not lead to an intentionally unavailable route

2.4 WHEN a deployment includes the Facebook importer THEN the system SHALL require migration `0057_facebook_imports` to be applied before application traffic is promoted, including the importer records and WhatsApp-phone verification prerequisites required by the released schema

2.5 WHEN `enableFacebookImport` changes state THEN the system SHALL reflect the new route and navigation availability within the intended 30-second refresh window without requiring force-dynamic rendering

2.6 WHEN `enableFacebookImport` is enabled and `notifyImportedOwners` is disabled THEN the system SHALL allow authorized users to access and use the importer without sending an owner notification

The fix-checking property is:

```pascal
// Property: Fix Checking - Facebook Import Route Availability
FOR ALL X WHERE isBugCondition(X) DO
  result ← F'(X)

  IF X.kind = "route_request" THEN
    ASSERT result.rendersRequestedImporterPage = true
    ASSERT result.isGenericPageNotFound = false
  ELSE IF X.kind = "navigation_render" THEN
    ASSERT result.importsLinkVisible = false
  ELSE IF X.kind = "deployment_promotion" THEN
    ASSERT result.trafficPromotedOnlyAfterMigration0057 = true
  END IF
END FOR
```

### Unchanged Behavior (Regression Prevention)

The fix must preserve the master feature gate, staff authorization, independent notification rollout, valid not-found cases, and the existing cache strategy.

3.1 WHEN `enableFacebookImport` is disabled and an authenticated `ops` or `admin` user directly requests an importer route THEN the system SHALL CONTINUE TO conceal the feature with the generic **Page Not Found** response

3.2 WHEN `enableFacebookImport` is disabled and an importer server action is invoked directly THEN the system SHALL CONTINUE TO reject the action without creating, changing, publishing, or discarding an import

3.3 WHEN an unauthenticated user requests an importer route THEN the system SHALL CONTINUE TO redirect the user to sign in rather than reveal the importer

3.4 WHEN an authenticated user whose role is neither `ops` nor `admin` requests an importer route or invokes an importer action THEN the system SHALL CONTINUE TO deny Back Office access

3.5 WHEN `notifyImportedOwners` is disabled while `enableFacebookImport` is enabled THEN the system SHALL CONTINUE TO keep owner messaging off while permitting the import workflow

3.6 WHEN `notifyImportedOwners` is enabled while `enableFacebookImport` is disabled THEN the system SHALL CONTINUE TO keep importer pages and actions unavailable because the notification flag does not override the master import flag

3.7 WHEN an authorized user requests `/back-office/imports/{id}` with an invalid identifier or an identifier that has no import record THEN the system SHALL CONTINUE TO return **Page Not Found**

3.8 WHEN importer pages render or feature-flag state is refreshed THEN the system SHALL CONTINUE TO use the intended `revalidate = 30` cache policy rather than `force-dynamic`

3.9 WHEN users navigate to non-import Back Office pages THEN the system SHALL CONTINUE TO preserve their existing routes, navigation, authorization, and behavior

The preservation property is:

```pascal
// Property: Preservation Checking
FOR ALL X WHERE NOT isBugCondition(X) DO
  ASSERT F(X) = F'(X)
END FOR
```
