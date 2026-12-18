// F-031: what the weekly digest tests share. The answer key is written for the pack's day T at noon (Canberra), a Tuesday, and the records mock
// moves every seed date by whole days to the run day. So the test starts the system with a clock at noon on the run day, and moves each
// weekday the digest uses (the default day, and the days users chose) by the same number of weekdays, so every digest moment sits where the
// key puts it. Test-only: nothing under services/, mocks/ or apps/ imports this file.
import { readFileSync } from "node:fs";
import { canberraDateOf } from "../../packages/commitment-rules/canberra-date";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { recordsWorldOf, seededAdministrator } from "./admin-doors";
import { dataQualityKey, keyUser } from "./data-quality-key";
import { sweepProfilePath } from "./register-doors";
import { storedSettingRows, writeSettingRow } from "./setting-rows";

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;
const ZONE_HOUR = new Intl.DateTimeFormat("en-GB", { timeZone: "Australia/Sydney", hour: "2-digit", hourCycle: "h23" });

/** The instant at which a Canberra clock shows noon on a date. */
function canberraNoon(date: string): Date {
  for (const offsetHours of [11, 10]) {
    const candidate = new Date(Date.parse(`${date}T12:00:00Z`) - offsetHours * 3_600_000);
    if (ZONE_HOUR.format(candidate) === "12") return candidate;
  }
  throw new Error(`no-canberra-noon ${date}`);
}

/** The pack's day T as a date, and the weekdays the run day is after it (0 to 6). */
function weekdayShift(runDay: string): number {
  const anchor = (JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { calendarAnchorT: string }).calendarAnchorT;
  const days = Math.round((Date.parse(runDay) - Date.parse(anchor)) / DAY_MILLISECONDS);
  return ((days % 7) + 7) % 7;
}

const shiftedDay = (day: string, shift: number): string => DAYS[(DAYS.indexOf(day as (typeof DAYS)[number]) + shift) % 7];

/** The system, with the digest's clock at noon on the run day and every weekday moved to match (see the top of this file). */
export async function startDigestSystem(): Promise<StartedSystem> {
  const runDay = canberraDateOf(new Date());
  const noon = canberraNoon(runDay);
  // The backend accepts a test clock only when the harness marker is set (as startSystem does for its other test doors).
  process.env.SRIH_TEST_HARNESS = "1";
  const system = await startSystem({ profilePath: sweepProfilePath(), backendExtras: { relationshipClock: () => new Date(noon) }, write: () => undefined });
  const shift = weekdayShift(runDay);
  if (shift === 0) return system;

  const world = recordsWorldOf(system);
  const admin = seededAdministrator();
  const key = "notification.digest.dayAndTime";
  const stored = JSON.parse((await storedSettingRows(world, admin))[key].value) as { day: string; time: string };
  await writeSettingRow(world, admin, key, JSON.stringify({ ...stored, day: shiftedDay(stored.day, shift) }));
  for (const row of system.records.readRows("srih_digestchoices")) {
    system.records.changeRow("srih_digestchoices", String(row.srih_digestchoiceid), { srih_day: shiftedDay(String(row.srih_day), shift) });
  }
  return system;
}

export const digestOf = (system: StartedSystem, token: string): Promise<DoorReply> => callBackend(system, token, "GET", "/api/v1/digest");

export interface KeyDigest {
  user: string; refused: boolean; empty: boolean;
  whatChanged: Array<{ caseId: string; kind: "confirmed" | "changed" | "recertified" }>;
  whatIsOverdue: string[]; whatIsNext: string[];
  newInteractionsByRole?: Array<{ roleName: string; retired: boolean; interactions: string[] }>;
  absentEverywhere: string[];
}

export const keyDigests = (): KeyDigest[] => (dataQualityKey() as unknown as { digests: KeyDigest[] }).digests;
export const keyDigestOf = (alias: string): KeyDigest => {
  const found = keyDigests().find((one) => one.user === alias);
  if (found === undefined) throw new Error(`The data quality key has no digest for ${alias}.`);
  return found;
};
export const digestTokenOf = (system: StartedSystem, alias: string): Promise<string> => system.tokenFor(keyUser(alias));
