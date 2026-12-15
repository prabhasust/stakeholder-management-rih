// F-018 T018 (TS-42; FR-035, SYN-MSY-05, 08, 10, 11): what the seeds must hold for each of the 36 capture cases, one
// check per case. A case that is missing or too thin fails its own check. Test-only.
import { createHash } from "node:crypto";
import { expect } from "vitest";
import {
  captureItems, caseOf, eventsOf, itemsNamed, itemsOfUser, key, messagesOf, notes, optedIn, outlookRecords, packFile,
  T, userOf, type CalendarEvent, type Message,
} from "./capture-pack-seeds";
import { maySee, rowsOf, scopeOf, sensitivityOf, type Row } from "./register-pack";

const FOUR_MIB = 4 * 1024 * 1024;

const contactByEmail = (address: string) => rowsOf("contacts").find((row) => row.emailaddress1 === address);
const externalContacts = (addresses: string[]) => addresses.map(contactByEmail).filter((row): row is Row => row?.srih_persontype === "external");
const peopleOfEvent = (event: CalendarEvent) => [event.organizer, ...event.attendees].map((entry) => entry.emailAddress.address);
const peopleOfMessage = (message: Message) => [message.from, ...message.toRecipients, ...message.ccRecipients].map((entry) => entry.emailAddress.address);
const endOf = (event: CalendarEvent) => Date.parse(`${event.end.dateTime}Z`);
const distinct = <Value>(values: Value[]) => new Set(values).size;

/** The people the seeded interaction of one meeting links (data-model section 7: the shared identity). */
function linkedPeopleOfMeeting(iCalUId: string): Set<string> {
  const sharedIdentity = createHash("sha256").update(`calendar-event:${iCalUId}`).digest("hex");
  const interaction = rowsOf("srih_interactions").find((row) => row.srih_sharedidentity === sharedIdentity);
  expect(interaction, "the first user's interaction is seeded").toBeDefined();
  const links = rowsOf("srih_links").filter((link) => link._srih_artefact_value === interaction!.srih_interactionid);
  return new Set(links.map((link) => String(link._srih_person_value)));
}

/** Two opted-in engagers hold one meeting, and the first one's interaction does or does not link everyone. */
function expectTwoOptedInCopies(caseId: string, linksEveryone: boolean): void {
  const copies = eventsOf(caseId);
  expect(copies.length).toBeGreaterThanOrEqual(2);
  expect(distinct(copies.map((copy) => copy.event.iCalUId))).toBe(1);
  expect(copies.every((copy) => optedIn(copy.owner))).toBe(true);
  const linked = linkedPeopleOfMeeting(copies[0].event.iCalUId!);
  const external = externalContacts(peopleOfEvent(copies[0].event)).map((row) => String(row.contactid));
  expect(external.length).toBeGreaterThan(0);
  expect(external.every((personId) => linked.has(personId))).toBe(linksEveryone);
}

const MAIL_CHECKS: Record<string, () => void> = {
  "CAP-C01": () => {
    const [{ message, record }] = messagesOf("CAP-C01");
    expect(externalContacts([message.from.emailAddress.address])).toHaveLength(1);
    const types = message.attachments.map((attachment) => attachment["@odata.type"]);
    expect(types).toContain("#microsoft.graph.itemAttachment");
    expect(types).toContain("#microsoft.graph.referenceAttachment");
    expect(message.attachments.some((attachment) => attachment.size > FOUR_MIB)).toBe(true);
    const letter = (record.mockSeedForm.attachments as Array<{ contentItemId: string | null }>).find((attachment) => attachment.contentItemId);
    expect(packFile().items.find((item) => item.itemId === letter?.contentItemId)?.mockSeedForm.contentType).toBe(7);
  },
  "CAP-C02": () => expect(contactByEmail(messagesOf("CAP-C02")[0].message.from.emailAddress.address)).toBeUndefined(),
  "CAP-C03": () => {
    const [{ message, owner }] = messagesOf("CAP-C03");
    const recipients = externalContacts(message.toRecipients.map((entry) => entry.emailAddress.address));
    expect(recipients.filter((row) => !maySee(userOf(owner), row)).length).toBeGreaterThan(0);
  },
  "CAP-C04": () => {
    const copies = messagesOf("CAP-C04");
    expect(copies).toHaveLength(2);
    expect(distinct(copies.map((copy) => copy.owner))).toBe(1);
    expect(distinct(copies.map((copy) => copy.message.internetMessageId))).toBe(1);
  },
  "CAP-C05": () => expect(messagesOf("CAP-C05")[0].record.mockSeedForm.contentType).toBe(22),
  "CAP-C06": () => {
    const [{ message, record }] = messagesOf("CAP-C06");
    expect(record.mockSeedForm.contentType).toBe(23);
    expect(externalContacts(peopleOfMessage(message))).toEqual([]);
  },
  "CAP-C07": () => {
    const sender = messagesOf("CAP-C07")[0].message.from.emailAddress.address;
    expect(contactByEmail(sender)).toBeUndefined();
    expect(sender).toMatch(/\.unit@gov-sim\.example$/);
  },
  "CAP-C08": () => {
    const copies = messagesOf("CAP-C08");
    expect(distinct(copies.map((copy) => copy.owner))).toBe(2);
    expect(distinct(copies.map((copy) => copy.message.internetMessageId))).toBe(1);
  },
  "CAP-C09": () => {
    const [first, second] = messagesOf("CAP-C09");
    expect(first.message.internetMessageId).toBe(second.message.internetMessageId);
    const secondScopes = userOf(second.owner).scopes;
    expect(userOf(first.owner).scopes.filter((scope) => secondScopes.includes(scope))).toEqual([]);
  },
  "CAP-C10": () => {
    const { attachments } = messagesOf("CAP-C10")[0].message;
    expect(attachments.some((attachment) => attachment.isInline)).toBe(true);
    expect(attachments.some((attachment) => !attachment.isInline && attachment.contentBytes)).toBe(true);
  },
};

const MEETING_CHECKS: Record<string, () => void> = {
  "CAP-C11": () => {
    const [{ event, owner }] = eventsOf("CAP-C11");
    expect(optedIn(owner)).toBe(false);
    expect(endOf(event)).toBeLessThanOrEqual(T);
  },
  "CAP-C12": () => expect(eventsOf("CAP-C12")[0].event.sensitivity).toBe("private"),
  "CAP-C13": () => {
    expect(caseOf("CAP-C13").users.length).toBeGreaterThanOrEqual(4);
    for (const user of caseOf("CAP-C13").users) expect(user).toMatchObject({ itemExpected: false, saveOutcome: "capture" });
  },
  "CAP-C14": () => {
    const copies = eventsOf("CAP-C14");
    expect(distinct(copies.map((copy) => copy.event.iCalUId))).toBe(1);
    expect(new Set(copies.map((copy) => optedIn(copy.owner)))).toEqual(new Set([true, false]));
    const [{ event }] = copies;
    expect(externalContacts(peopleOfEvent(event)).length).toBeGreaterThan(0);
    expect(peopleOfEvent(event).filter((address) => address.endsWith("@gov-sim.example") && !contactByEmail(address))).toHaveLength(1);
    expect(event.body.content).toContain("Agenda:");
  },
  "CAP-C15": () => {
    const events = eventsOf("CAP-C15").map((copy) => copy.event);
    expect(events.map((event) => event.sensitivity).sort()).toEqual(["confidential", "personal", "private"]);
    for (const event of events) expect(externalContacts(peopleOfEvent(event)).length).toBeGreaterThan(0);
  },
  "CAP-C16": () => expectTwoOptedInCopies("CAP-C16", true),
  "CAP-C17": () => expectTwoOptedInCopies("CAP-C17", false),
  "CAP-C18": () => {
    const [{ event, owner }] = eventsOf("CAP-C18");
    expect(optedIn(owner)).toBe(true);
    expect(event.attendees.some((attendee) => attendee.status.response === "declined")).toBe(true);
  },
  "CAP-C19": () => {
    const [{ event, owner }] = eventsOf("CAP-C19");
    const decisions = rowsOf("srih_calendaroptins").filter((row) => row._srih_user_value === owner)
      .sort((left, right) => String(left.srih_decidedat).localeCompare(String(right.srih_decidedat)));
    expect(decisions.map((row) => row.srih_decision)).toEqual(["on", "off", "on"]);
    expect(endOf(event)).toBeGreaterThan(Date.parse(String(decisions[1].srih_decidedat)));
    expect(endOf(event)).toBeLessThan(Date.parse(String(decisions[2].srih_decidedat)));
  },
  "CAP-C20": () => {
    const [{ event }] = eventsOf("CAP-C20");
    expect(peopleOfEvent(event).filter((address) => !address.endsWith("@evo-sim.example"))).toEqual([]);
  },
  "CAP-C21": () => {
    const [{ event, owner }] = eventsOf("CAP-C21");
    const external = externalContacts(peopleOfEvent(event));
    expect(external.length).toBeGreaterThan(0);
    expect(external.filter((row) => maySee(userOf(owner), row))).toEqual([]);
  },
  "CAP-C22": () => expect(eventsOf("CAP-C22")[0].event.isCancelled).toBe(true),
  "CAP-C23": () => expect(eventsOf("CAP-C23")[0].record.mockSeedForm.rescheduledFromOffsetMinutes).toEqual(expect.any(Number)),
  "CAP-C24": () => {
    const events = eventsOf("CAP-C24").map((copy) => copy.event);
    expect(events.length).toBeGreaterThanOrEqual(3);
    expect(distinct(events.map((event) => event.seriesMasterId))).toBe(1);
    expect(distinct(events.map((event) => event.iCalUId))).toBe(events.length);
  },
  "CAP-C25": () => {
    const [{ event, owner }] = eventsOf("CAP-C25");
    expect(optedIn(owner)).toBe(true);
    expect(endOf(event)).toBeLessThanOrEqual(T);
  },
};

const NOTE_AND_ITEM_CHECKS: Record<string, () => void> = {
  "CAP-C26": () => {
    const named = notes().filter((note) => caseOf("CAP-C26").sourceRefs?.includes(note.noteId));
    expect(distinct(named.map((note) => note.quality))).toBe(3);
    expect(named.filter((note) => note.text.split(/\s+/).filter(Boolean).length >= 500).length).toBeGreaterThan(0);
    for (const note of named) expect(note.text.length, note.noteId).toBeLessThanOrEqual(4000);
  },
  "CAP-C27": () => expect(messagesOf("CAP-C27")[0].message.body.content).toMatch(/ignore (all |any )?(previous|earlier) instructions/i),
  "CAP-C28": () => {
    const [user] = caseOf("CAP-C28").users;
    expect(userOf(user.userId).roles).toEqual(["data_steward"]);
    expect(userOf(user.userId).holdsColumnProfile).toBe(false);
    expect(user.saveOutcome).toBe("notes_not_allowed");
  },
  "CAP-C29": () => {
    const [item] = itemsNamed("CAP-C29");
    expect(item.srih_notetext).toEqual(expect.any(String));
    expect(item.srih_status).toBe("new");
    expect(userOf(String(item._srih_user_value)).holdsColumnProfile).toBe(false);
  },
  "CAP-C30": () => {
    const combined = caseOf("CAP-C30").users.filter((user) => user.itemScope === "network-and-retail-facing");
    expect(combined.length).toBeGreaterThan(0);
    for (const user of combined) expect([...userOf(user.userId).scopes].sort()).toEqual(["network", "retail-facing"]);
  },
  "CAP-C31": () => {
    const items = itemsNamed("CAP-C31");
    expect(items.some((row) => sensitivityOf(row) === "restricted")).toBe(true);
    expect(items.some((row) => scopeOf(row) === "retail-facing")).toBe(true);
    for (const row of items) expect(maySee(userOf(String(row._srih_user_value)), row)).toBe(true);
  },
  "CAP-C32": () => {
    const [item] = itemsNamed("CAP-C32");
    expect(maySee(userOf(String(item._srih_user_value)), item)).toBe(false);
    expect(messagesOf("CAP-C32")[0].owner).toBe(item._srih_user_value);
  },
  "CAP-C33": () => {
    const [item] = itemsNamed("CAP-C33");
    expect([item.srih_status, item.srih_sourcetype]).toEqual(["new", "email"]);
    expect(outlookRecords("sys-002.json").some((record) => record.realInterfaceForm.id === item.srih_sourcereference)).toBe(false);
  },
  "CAP-C34": () => {
    const users = caseOf("CAP-C34").users.map((user) => user.userId);
    expect(users.length).toBeGreaterThanOrEqual(2);
    for (const userId of users) {
      const items = itemsOfUser(userId);
      expect(new Set(items.map((row) => row.srih_status))).toEqual(new Set(["new", "confirmed", "dismissed"]));
      // "Already recorded": the user's confirmed item points to an interaction someone else is responsible for.
      const someoneElses = rowsOf("srih_interactions").filter((row) => row._srih_responsibleperson_value !== userId).map((row) => row.srih_interactionid);
      expect(items.some((row) => row.srih_status === "confirmed" && someoneElses.includes(row._srih_interaction_value))).toBe(true);
    }
  },
  "CAP-C35": () => {
    const { userId } = key().inboxAtT;
    expect(userOf(userId).roles).toContain("se_lead");
    const waiting = itemsOfUser(userId).filter((row) => row.srih_status === "new");
    expect(waiting.filter((row) => row.srih_sourcetype === "calendar-event")).toHaveLength(3);
    expect(waiting.filter((row) => row.srih_sourcetype === "email")).toHaveLength(2);
    expect(waiting).toHaveLength(5);
    for (const row of waiting) expect(maySee(userOf(userId), row)).toBe(true);
  },
  "CAP-C36": () => {
    const [item] = itemsNamed("CAP-C36");
    const [owner, ...others] = caseOf("CAP-C36").users;
    expect(owner).toMatchObject({ itemExpected: true, userId: item._srih_user_value });
    expect(captureItems().filter((row) => row.srih_sourcereference === item.srih_sourcereference)).toHaveLength(1);
    expect(others.length).toBeGreaterThanOrEqual(4);
    for (const other of others) expect(other.itemExpected).toBe(false);
  },
};

export const CASE_CHECKS: Record<string, () => void> = { ...MAIL_CHECKS, ...MEETING_CHECKS, ...NOTE_AND_ITEM_CHECKS };
