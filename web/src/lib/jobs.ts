import { expirePending } from "./booking";
import { pruneRateLimits } from "./api";
import { sendReminders } from "./zns/events";

/** Everything the 15-minute cron does. Expiry runs first so expired holds are not reminded. */
export async function runScheduledJobs(now = new Date()) {
  const expiry = await expirePending(now);
  const reminders = await sendReminders(now);
  await pruneRateLimits(now.getTime());
  return { ...expiry, ...reminders };
}
