## claude-code · task 039 · CLAIMED

- **did:** claimed task 039 - Every create or change of an employee's assistant login, name or active state in SMLLineCRM is pushed to sml-hr `PUT /api/v1/sync/staff/<username>`, and a script backfills all current employees.
- **files touched:** none yet (claimed: docker-compose.yml docs/STATUS.md docs/direction.md line-kpi-system/src/api/routes/employeeRoutes.ts line-kpi-system/src/config/index.ts line-kpi-system/src/scripts/sync-hr-staff.ts line-kpi-system/src/services/HrStaffSync.ts)
- **decided:** none
- **not checked:** nothing has been done yet
- **next:** start at .team/tasks/039-hr-staff-sync.md

## claude-code · task 039 · DONE

- **did:** `HrStaffSync.ts` pushes an employee (displayName, crmEmployeeId, active = isActive && assistantLoginEnabled) to sml-hr after `PUT /employees/:id`, `DELETE /employees/:id`, `PUT /:id/assistant-login` and `DELETE /:id/assistant-login` (old username pushed inactive); `scripts/sync-hr-staff.ts` backfills all employees with an assistant username. Disabled when `HR_SYNC_URL` or `HR_SYNC_API_KEY` is empty.
- **files touched:** line-kpi-system/src/services/HrStaffSync.ts line-kpi-system/src/scripts/sync-hr-staff.ts line-kpi-system/src/api/routes/employeeRoutes.ts line-kpi-system/src/config/index.ts docker-compose.yml docs/STATUS.md docs/direction.md
- **decided:** SMLLineCRM owns staff identity and pushes to sml-hr; the push runs after the save and never fails or delays the CRM request (5 s timeout, status logged, key never logged).
- **not checked:** `npx tsc --noEmit` passes; a local backend on local MongoDB against local sml-hr (127.0.0.1:8790) passed 8 lifecycle checks (create, set login, login on/off, name change, deactivate/reactivate, remove login) and an env-empty run sent nothing; the backfill script refused missing env, stopped on a wrong key (401) and updated on the right one. Not checked: changing an assistant username (sml-hr answers 409 until it renames by crmEmployeeId), production, the Docker image, the admin UI path through the proxy.
- **next:** after sml-hr supports rename by crmEmployeeId, rerun the rename case; on deploy set the two env vars and run the backfill once.
