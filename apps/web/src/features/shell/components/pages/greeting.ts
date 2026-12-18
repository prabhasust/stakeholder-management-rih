// Home's page title (F-051 FR-039, A-07): a greeting by Canberra time with the first word of the display name.
const CANBERRA_HOUR = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", hour: "numeric", hourCycle: "h23" });

export function greetingOf(now: Date, displayName: string): string {
  const hour = Number(CANBERRA_HOUR.formatToParts(now).find((part) => part.type === "hour")?.value);
  const words = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = displayName.trim().split(/\s+/)[0];
  return firstName === "" ? words : `${words}, ${firstName}`;
}
