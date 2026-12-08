// Marks a waiting meeting that was cancelled after it was offered (FR-010; ADR-F018-02). Only items matching offered,
// still `new`, for meetings that ended in the last 7 days are looked at, newest first and at most 20 a run, so the
// calendar is not asked about old meetings over and over.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { captureAccessOf } from "./capture-access";
import { withCaptureChangeRecorded, type CaptureRecording } from "./capture-logging";
import { ownItems } from "./capture-records";
import type { ProposedFields } from "./fit-to-column";
import { CalendarUnreadable, fromStore, type MatchingRun } from "./matching-run";

const LOOK_BACK_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;
const MOST_RE_READS = 20;

interface WaitingMeeting {
  item: StoredRecord;
  fields: ProposedFields;
}

/** Every waiting calendar item of the user. */
async function waitingMeetings(run: MatchingRun): Promise<WaitingMeeting[]> {
  const found: WaitingMeeting[] = [];
  let cursor: string | undefined;
  do {
    const page = fromStore(await ownItems(run.reader.request, {
      where: { status: "new", sourceType: "calendar-event" }, fields: ["sourceReference", "proposedSummaryAndFields"],
      pageSize: 100, cursor,
    }));
    for (const item of page.records) {
      found.push({ item, fields: JSON.parse(String(item.proposedSummaryAndFields)) as ProposedFields });
    }
    cursor = page.nextCursor;
  } while (cursor !== undefined);
  return found;
}

function isDue(meeting: WaitingMeeting, now: Date): boolean {
  const { origin, endsAt, storedMarks } = meeting.fields;
  if (origin !== "matched" || endsAt === null || storedMarks.includes("meeting_cancelled")) return false;
  return now.getTime() - Date.parse(endsAt) <= LOOK_BACK_MILLISECONDS;
}

/** Adds the `meeting_cancelled` mark to a waiting item. */
export async function markMeetingCancelled(
  recording: CaptureRecording, item: StoredRecord, fields: ProposedFields,
): Promise<ConnectorResult<unknown>> {
  const changed: ProposedFields = { ...fields, storedMarks: [...fields.storedMarks, "meeting_cancelled"] };
  return withCaptureChangeRecorded(recording, {
    step: "marked_cancelled", action: "edit", itemId: item.id, ...captureAccessOf(await recording.reader.user()),
    call: () => recording.reader.request.store.updateRecord("capture-item", item.id, item.version, {
      proposedSummaryAndFields: JSON.stringify(changed),
    }),
  });
}

export async function markCancelledMeetings(run: MatchingRun): Promise<void> {
  const due = (await waitingMeetings(run)).filter((meeting) => isDue(meeting, run.now))
    .sort((one, other) => String(other.fields.endsAt).localeCompare(String(one.fields.endsAt)))
    .slice(0, MOST_RE_READS);
  for (const meeting of due) {
    await run.stillOn();
    const read = await run.calendar.readEvent({ eventRef: String(meeting.item.sourceReference), optInState: "opted_in" });
    if (read.status === "failure") {
      // Gone, or since marked private: there is nothing to say about it.
      if (read.error.category === "not_found") continue;
      throw new CalendarUnreadable(read);
    }
    if (read.value.isCancelled) fromStore(await markMeetingCancelled(run, meeting.item, meeting.fields));
  }
}
