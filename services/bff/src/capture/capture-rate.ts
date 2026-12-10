// The signed-in user's own capture rate (FR-027, DC-05; data-model section 10): of the meetings calendar matching found
// in a period, how many they confirmed. Only their own rate records are read. There is no figure for anyone else.
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { canberraDayOf } from "../register/organisation-change";
import type { RegisterReader } from "../register/register-reads";
import { asOneCaptureRead } from "./capture-logging";
import { ownRateRecords } from "./capture-records";

const ONE_DAY = 24 * 60 * 60 * 1000;
/** The period when none is asked for ends today and starts this many days earlier (DEC-F018-17). */
const USUAL_DAYS_BACK = 90;
/** A leap year, counting the first and the last day. */
const MOST_DAYS = 366;

/** A period as two `YYYY-MM-DD` days, both included. */
export interface Period {
  from: string;
  to: string;
}

export interface CaptureRate extends Period {
  matched: number;
  confirmed: number;
  /** Whole per cent; null when no meeting was matched. */
  rate: number | null;
}

const dayBefore = (day: string, days: number) => new Date(Date.parse(day) - days * ONE_DAY).toISOString().slice(0, 10);

/** The period asked for, with what was left out filled in: it ends today in Canberra unless told otherwise. */
export function periodAsked(from: string | null, to: string | null, now: Date): Period {
  const last = to ?? canberraDayOf(now);
  return { from: from ?? dayBefore(last, USUAL_DAYS_BACK), to: last };
}

export const endsBeforeItStarts = ({ from, to }: Period): boolean => to < from;

export const isTooLong = ({ from, to }: Period): boolean => (Date.parse(to) - Date.parse(from)) / ONE_DAY + 1 > MOST_DAYS;

/** Counts the user's rate records whose day is in the period. One read, logged once. */
export function rateOf(reader: RegisterReader, { from, to }: Period): Promise<ConnectorResult<CaptureRate>> {
  return asOneCaptureRead(reader, "getMyCaptureRate", async (): Promise<ConnectorResult<CaptureRate>> => {
    let matched = 0;
    let confirmed = 0;
    let cursor: string | undefined;
    for (;;) {
      const page = await ownRateRecords(reader.request, { fields: ["countedOn", "confirmed"], pageSize: 100, cursor });
      if (page.status === "failure") return page;
      for (const record of page.value.records) {
        const countedOn = String(record.countedOn);
        if (countedOn < from || countedOn > to) continue;
        matched += 1;
        if (record.confirmed === true) confirmed += 1;
      }
      cursor = page.value.nextCursor;
      if (cursor === undefined) {
        const rate = matched === 0 ? null : Math.round((confirmed / matched) * 100);
        return { ...page, value: { from, to, matched, confirmed, rate } };
      }
    }
  }, (reply) => reply.status === "success");
}
