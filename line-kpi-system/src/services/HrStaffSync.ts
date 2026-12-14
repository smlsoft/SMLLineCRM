/**
 * Pushes employees to the sml-hr staff sync API (`PUT /api/v1/sync/staff/<username>`).
 * SMLLineCRM owns who the staff are; sml-hr keeps its own passwords, roles, approvers and quotas.
 * Only employees with an assistant username are pushed: that username is the HR username and the
 * Hermes profile name. The API key is never logged.
 */

export interface HrSyncTarget {
  url: string;
  apiKey: string;
}

export interface HrStaffInput {
  _id: unknown;
  name: string;
  isActive?: boolean;
  assistantUsername?: string | null;
  assistantLoginEnabled?: boolean;
}

export type HrPushResult = { username: string; status: number | 'error'; detail?: string };

const TIMEOUT_MS = 5000;

/** Active in HR only while the employee is active and their assistant login is switched on. */
export function hrActive(emp: HrStaffInput): boolean {
  return emp.isActive !== false && emp.assistantLoginEnabled === true;
}

/** Sends one PUT. `active` overrides the computed state (used for a removed login). */
export async function pushStaff(
  target: HrSyncTarget,
  username: string,
  emp: HrStaffInput,
  active: boolean = hrActive(emp)
): Promise<HrPushResult> {
  const base = target.url.replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/api/v1/sync/staff/${encodeURIComponent(username)}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-api-key': target.apiKey },
      body: JSON.stringify({ displayName: emp.name, crmEmployeeId: String(emp._id), active }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 200 || res.status === 201) return { username, status: res.status };
    const text = await res.text().catch(() => '');
    return { username, status: res.status, detail: text.slice(0, 200) };
  } catch (err) {
    return { username, status: 'error', detail: (err as Error).message };
  }
}

function logResult(r: HrPushResult): void {
  if (r.status === 200 || r.status === 201) return;
  console.warn(`[HrStaffSync] push ${r.username} failed: ${r.status}${r.detail ? ` ${r.detail}` : ''}`);
}

/**
 * Pushes an employee after a change, without ever failing or delaying the caller.
 * `previousUsername`: the username before this change; when the login was removed it is
 * pushed as inactive so HR stops treating that person as staff.
 * Does nothing when the target is not configured.
 */
export function syncEmployeeToHr(
  target: HrSyncTarget,
  emp: HrStaffInput,
  previousUsername?: string | null
): void {
  if (!target.url || !target.apiKey) return;
  const username = emp.assistantUsername || null;
  const jobs: Promise<HrPushResult>[] = [];
  if (username) jobs.push(pushStaff(target, username, emp));
  else if (previousUsername) jobs.push(pushStaff(target, previousUsername, emp, false));
  for (const j of jobs) j.then(logResult, (err) => console.warn('[HrStaffSync] push failed:', err));
}
