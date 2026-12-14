/**
 * Pushes every employee that has an assistant username to sml-hr, so HR matches SMLLineCRM.
 * Use once after HR is deployed, or any time to repair drift. Safe to repeat (PUT is an upsert).
 *
 * Run: MONGODB_URI="..." HR_SYNC_URL="http://hr:8790" HR_SYNC_API_KEY="..." \
 *        node dist/scripts/sync-hr-staff.js
 * Reads everything from the environment only; it does not load .env and never prints the key.
 */
import mongoose from 'mongoose';
import { Employee } from '../models/Employee';
import { pushStaff } from '../services/HrStaffSync';

async function main(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI ?? '';
  const target = { url: process.env.HR_SYNC_URL ?? '', apiKey: process.env.HR_SYNC_API_KEY ?? '' };
  if (!mongoUri || !target.url || !target.apiKey) {
    console.error('Refusing: MONGODB_URI, HR_SYNC_URL and HR_SYNC_API_KEY must all be set.');
    process.exit(2);
  }
  await mongoose.connect(mongoUri);
  try {
    const employees = await Employee.find({ assistantUsername: { $type: 'string' } })
      .select('name isActive assistantUsername assistantLoginEnabled')
      .lean();
    let created = 0;
    let updated = 0;
    let failed = 0;
    for (const emp of employees) {
      const r = await pushStaff(target, emp.assistantUsername as string, emp);
      if (r.status === 201) created++;
      else if (r.status === 200) updated++;
      else {
        failed++;
        console.error(`${r.username}: ${r.status}${r.detail ? ` ${r.detail}` : ''}`);
        if (r.status === 401) break;
      }
    }
    console.log(`employees: ${employees.length}, ${created} created, ${updated} updated, ${failed} failed`);
    process.exitCode = failed ? 1 : 0;
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
