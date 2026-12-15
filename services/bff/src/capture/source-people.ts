// The people a message or meeting names, as the source gives them: name, work email and part (FR-004, FR-011, BRU-13;
// data-model §2.1). Nothing here is a register person: matching happens when the item is opened (people-matching.ts).
import type { CalendarEvent } from "../../../../connectors/outlook-calendar/port";
import type { SavedMessage } from "../../../../connectors/outlook-mail/port";

export interface SourcePerson {
  name: string;
  workEmail: string;
  part: "sender" | "recipient" | "organiser" | "attendee";
  /** Only a meeting attendee can decline. Someone who did is listed but never matched (FR-008). */
  declined: boolean;
}

/** Each address once, whatever its capitals; the first mention (the sender or organiser) is the one kept. */
function onceEachAddress(people: readonly SourcePerson[]): SourcePerson[] {
  const seen = new Set<string>();
  return people.filter((person) => {
    const address = person.workEmail.toLowerCase();
    if (seen.has(address)) return false;
    seen.add(address);
    return true;
  });
}

/** The sender, then everyone the message was sent or copied to. The signed-in user stays in like anyone else. */
export function sourcePeopleOfMessage(message: Pick<SavedMessage, "sender" | "recipients">): SourcePerson[] {
  const { name, workEmail } = message.sender;
  return onceEachAddress([
    { name, workEmail, part: "sender", declined: false },
    ...message.recipients.map((to): SourcePerson => ({ name: to.name, workEmail: to.workEmail, part: "recipient", declined: false })),
  ]);
}

/** The organiser, then every attendee. The signed-in user stays in like anyone else. */
export function sourcePeopleOfEvent(event: Pick<CalendarEvent, "organiser" | "attendees">): SourcePerson[] {
  const { name, workEmail } = event.organiser;
  return onceEachAddress([
    { name, workEmail, part: "organiser", declined: false },
    ...event.attendees.map((attendee): SourcePerson => ({
      name: attendee.name, workEmail: attendee.workEmail, part: "attendee", declined: attendee.response === "declined",
    })),
  ]);
}
