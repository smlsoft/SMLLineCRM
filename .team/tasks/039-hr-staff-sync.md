# Task 039: Push employee changes to the sml-hr sync API

GOAL: Every create or change of an employee's assistant login, name or active state in SMLLineCRM is pushed to sml-hr `PUT /api/v1/sync/staff/<username>`, and a script backfills all current employees.
MODE: do
FILES: line-kpi-system/src/services/HrStaffSync.ts line-kpi-system/src/api/routes/employeeRoutes.ts line-kpi-system/src/config/index.ts line-kpi-system/src/scripts/sync-hr-staff.ts docker-compose.yml docs/STATUS.md docs/direction.md
DONE-WHEN: `cd line-kpi-system && npx tsc --noEmit` passes; with the backend on local MongoDB and `HR_SYNC_URL`/`HR_SYNC_API_KEY` pointing at a local sml-hr, setting an assistant login, renaming, disabling the login, deactivating and removing the login each show the expected row in sml-hr `GET /api/v1/sync/staff/<username>`; with the two env vars empty nothing is sent and the employee routes behave as before.

## Notes
- sml-hr contract: PUT body is strict `{displayName, crmEmployeeId, active, email?}`; header `x-api-key`; 201 created, 200 updated, 409 when the crmEmployeeId belongs to another username. Username = `assistantUsername`.
- `active` = `isActive && assistantLoginEnabled`. Only employees with an `assistantUsername` are pushed. Removing the login pushes `active: false` for the old username.
- The push runs after the save and never fails or delays the CRM request (timeout, log status only, never log the key).
- Production HR is not deployed yet, so production keeps the env vars empty until it is.
