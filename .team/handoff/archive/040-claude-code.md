## claude-code · task 040 · CLAIMED

- **did:** claimed task 040 - A dashboard user without the `employees` permission, or a caller with only the API key, cannot create or change an employee or set or remove an assistant login.
- **files touched:** none yet (claimed: docs/STATUS.md docs/direction.md line-kpi-system/src/api/middleware/jwtAuth.ts line-kpi-system/src/api/routes/employeeRoutes.ts)
- **decided:** none
- **not checked:** nothing has been done yet
- **next:** start at .team/tasks/040-employee-write-permission.md

## claude-code · task 040 · DONE

- **did:** the five employee write routes require the `employees` permission as it is in the database. Checked on a throwaway MongoDB through the dashboard proxy, before and after: refused, with nothing changed, without the permission, after a demotion, for a deactivated account and with the API key alone; working for a manager, a manager through a group and a superadmin. Employee reads with the API key alone still work.
- **files touched:** line-kpi-system/src/api/middleware/jwtAuth.ts line-kpi-system/src/api/routes/employeeRoutes.ts docs/STATUS.md docs/direction.md
- **decided:** the password-view route shares the same check (`readLiveAdmin`); its log and answers are as before.
- **not checked:** the employees screen in a browser; the password view with `ASSISTANT_PASSWORD_KEY` set. No automated test: `line-kpi-system` has no test setup.
- **next:** none
