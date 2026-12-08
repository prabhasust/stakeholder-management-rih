// Decides whether one ended meeting is offered, and offers it once (FR-008, FR-010, FR-012; data-model §5 and §9.1;
// ADR-F018-02). Not offered: cancelled, declined by the user, or with no stakeholder taking part whom the user may
// open. Private, confidential and personal meetings never reach this module: the calendar connector leaves them out.
import { randomUUID } from "node:crypto";
import type { CalendarEvent } from "../../../../connectors/outlook-calendar/port";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import { canberraDayOf } from "../register/organisation-change";
import { captureAccessOf } from "./capture-access";
import { withSourceLock } from "./capture-locks";
import { ownRateRecords } from "./capture-records";
import { createItem, instantOf, itemsOfSource, meetingSource } from "./inbox-items";
import { fromStore, StoreFailed, type MatchingRun } from "./matching-run";
import { proposePeople } from "./people-matching";
import { sourcePeopleOfEvent } from "./source-people";

function declinedBy(event: CalendarEvent, userAddress: string): boolean {
  const mine = userAddress.toLowerCase();
  return event.attendees.some((attendee) => attendee.response === "declined" && attendee.workEmail.toLowerCase() === mine);
}

/** Whether someone taking part is an external person the user may open. People who declined match as nobody. */
async function namesAStakeholder(run: MatchingRun, event: CalendarEvent, onDate: Date): Promise<boolean> {
  const proposed = await proposePeople(run.reader, sourcePeopleOfEvent(event), onDate.getTime());
  if (!proposed.ok) throw new StoreFailed(proposed.failure);
  return proposed.value.some((person) => person.match === "known_stakeholder");
}

/** One rate record per item: the day, in Canberra, the meeting ended, and whether it has been confirmed (FR-032). */
async function addRateRecord(run: MatchingRun, item: { id: string; status?: unknown }, end: Date): Promise<void> {
  const { request } = run.reader;
  const user = await run.reader.user();
  const id = randomUUID();
  const fields = {
    user: user.hubUserId, captureItem: item.id, countedOn: canberraDayOf(end), confirmed: item.status === "confirmed",
    ...captureAccessOf(user),
  };
  fromStore(await withChangeLogged(request, {
    operation: "captureRate", action: "create", storeTable: storeTableOf("capture-rate"), id: undefined, newIdOf: () => id,
    call: () => request.store.createRecord("capture-rate", fields, id),
  }));
}

/**
 * For a meeting that already has an item (saved by hand, or left by a run that failed half way): counts it once, on
 * the item that is waiting, else the confirmed one, else a dismissed one.
 */
async function countOnce(run: MatchingRun, items: readonly StoredRecord[], end: Date): Promise<void> {
  for (const item of items) {
    const counted = fromStore(await ownRateRecords(run.reader.request, { where: { captureItem: item.id }, pageSize: 1 }));
    if (counted.records.length > 0) return;
  }
  const preferred = items.find((item) => item.status === "new")
    ?? items.find((item) => item.status === "confirmed") ?? items[0];
  await addRateRecord(run, preferred, end);
}

/** Offers one ended meeting, if the rules allow. A meeting with an item of any status is never offered again. */
export async function offerMeeting(run: MatchingRun, event: CalendarEvent): Promise<void> {
  const start = instantOf(event.start);
  const end = instantOf(event.end);
  if (!start || !end || event.isCancelled || declinedBy(event, run.userAddress)) return;
  if (!(await namesAStakeholder(run, event, start))) return;

  const source = meetingSource(event, event.eventRef, "matched", { start, end });
  // The same lock a save by hand takes, so the two cannot both find "no item yet".
  await withSourceLock(run.reader.request.caller.objectId, source.sharedIdentity ?? source.reference, async () => {
    await run.stillOn();
    const there = fromStore(await itemsOfSource(run, source));
    if (there.length > 0) return countOnce(run, there, end);
    const id = fromStore(await createItem(run, source));
    run.offered += 1;
    await addRateRecord(run, { id, status: "new" }, end);
  });
}
