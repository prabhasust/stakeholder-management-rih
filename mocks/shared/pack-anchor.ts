// The pack's anchor T, for a mock that must undo the move the Outlook mocks make to seeded times (SYN-TIM-01). The mail and
// calendar mocks move every seeded time by the run's start less this instant; a mock that recognises a source by the time
// it was written in the seed (F-020 AST-13a) moves a received time back by the same amount.
import { readFileSync } from "node:fs";

const GENERATED_PACK = "data/synthetic/generated/pack.json";

/** The pack's anchor T at midnight UTC: the instant the seeds' times were written against. */
export function packAnchorTime(): number {
  const pack = JSON.parse(readFileSync(GENERATED_PACK, "utf8")) as { calendarAnchorT: string };
  return Date.parse(`${pack.calendarAnchorT}T00:00:00Z`);
}

/** How far the Outlook mocks moved seeded times in a run that started at `simulationNow`. */
export const seedShiftMilliseconds = (simulationNow: Date): number => simulationNow.getTime() - packAnchorTime();
