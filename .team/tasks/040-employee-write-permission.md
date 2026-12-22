# Task 040: Only managers may change employees and their assistant login

GOAL: A dashboard user without the `employees` permission, or a caller with only the API key, cannot create or change an employee or set or remove an assistant login.
MODE: do
FILES: line-kpi-system/src/api/middleware/jwtAuth.ts line-kpi-system/src/api/routes/employeeRoutes.ts docs/STATUS.md docs/direction.md
DONE-WHEN: against a throwaway MongoDB and through the dashboard proxy, all five employee write calls are refused without the permission, after a demotion, for a deactivated account and with the API key alone, and nothing changes in the database; they still work for a manager and a superadmin; employee reads with the API key alone still work; both packages pass `npx tsc --noEmit`.
