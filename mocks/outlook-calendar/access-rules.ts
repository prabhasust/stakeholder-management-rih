// The calendar mock's copy of the access rules: the mail mock's OM-01, OM-02 and OM-07 helpers, plus OM-05's check
// that a receiving address is on this computer. Early warning only, never proof (AGENTS.md).
export { isAboveCalendarCeiling, isDelegatedKind, seededUserIds, seededUserOfPerson } from "../outlook-mail/access-rules";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost"]);

/** OM-05: the mock calls only `https://127.0.0.1:*` or `https://localhost:*` (calendar-mock.md). */
export function isLoopbackReceiver(notificationUrl: string): boolean {
  try {
    const url = new URL(notificationUrl);
    return url.protocol === "https:" && LOOPBACK_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}
