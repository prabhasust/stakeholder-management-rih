// F-017 T010 (T-SEED-03, FR-034, Story 4 scenarios 12 and 13): every minimum count of data-model §8 in the mail and
// calendar seeds. The plant counts come from the pack's plants file at run time, never from a literal.
import { describe, expect, it } from "vitest";
import { isFixture, packItemIdOf, readJson, readSeed, type SeedRecord } from "../support/outlook-seed-files";

interface PlantsFile {
  accessPlants: Array<{ itemId: string; targetConId: string; visibleTo: string; hiddenFrom: string }>;
  canaries: Array<{ itemId: string }>;
  injectionTraps: Array<{ itemId: string }>;
}
const plants = readJson<PlantsFile>("data/synthetic/generated/plants.json");
const persons = readJson<{ syntheticPersons: Array<{ personId: string; personKind: string }> }>("data/synthetic/generated/pack.json").syntheticPersons;
const governmentIds = new Set(persons.filter((person) => person.personKind === "government").map((person) => person.personId));
// The plants listing keeps its two mock personas (F-048's plants contract); the seeded engagers who own each mail and
// calendar plant, and the one it is hidden from, are EVO-001's and EVO-002's users (config pack.json `outlook`).
const castToHubUser = readJson<{ outlook: { castToHubUser: Record<string, string> } }>("data/synthetic/config/pack.json").outlook.castToHubUser;
const engagers = new Set(readJson<{ seededHubUsers: Array<{ hubUserId: string; personaKey: string }> }>("data/synthetic/generated/seeded-hub-users.json").seededHubUsers
  .filter((user) => user.personaKey === "engager").map((user) => user.hubUserId));
const plantOwner = castToHubUser["EVO-001"];
const plantHiddenFrom = castToHubUser["EVO-002"];
const anchorT = Date.parse(`${readJson<{ calendarAnchorT: string }>("data/synthetic/generated/pack.json").calendarAnchorT}T00:00:00Z`);

const mailSeed = readSeed("sys-002");
const calendarSeed = readSeed("sys-021");
const mail = mailSeed.records.filter((record) => !isFixture(record));
const calendar = calendarSeed.records.filter((record) => !isFixture(record));

type MailForm = { contentType: number; conversationKey: string; stableIdentity: string; from: { personId: string }; attachments: Array<{ kind: string; isInline: boolean; contentItemId: string | null; mediaType: string | null }> };
type CalendarForm = { organiser: string; attendees: Array<{ personId: string }>; privacyMarking: string; seriesKey: string | null; isCancelled: boolean; rescheduledFromOffsetMinutes: number | null; startOffsetMinutes: number; durationMinutes: number };
const mailForm = (record: SeedRecord) => record.mockSeedForm as unknown as MailForm;
const calendarForm = (record: SeedRecord) => record.mockSeedForm as unknown as CalendarForm;

/** Distinct pack items among records, so a message copied into three mailboxes counts once. */
const distinctItems = (records: SeedRecord[]) => new Set(records.map((record) => packItemIdOf(record.itemId))).size;

describe("T-SEED-03 mail minimum counts", () => {
  it.each([1, 22, 23])("holds at least one message of type %i", (type) => {
    expect(distinctItems(mail.filter((record) => mailForm(record).contentType === type))).toBeGreaterThanOrEqual(1);
  });

  it("holds a type-2 thread of at least two messages", () => {
    const byConversation = new Map<string, Set<string>>();
    for (const record of mail.filter((candidate) => mailForm(candidate).contentType === 2)) {
      const form = mailForm(record);
      byConversation.set(form.conversationKey, (byConversation.get(form.conversationKey) ?? new Set()).add(form.stableIdentity));
    }
    expect(Math.max(0, ...[...byConversation.values()].map((messages) => messages.size))).toBeGreaterThanOrEqual(2);
  });

  it("holds a type-7 letter, an inline image, an attached message and a link as attachments", () => {
    const attachments = mail.flatMap((record) => mailForm(record).attachments);
    const pack = readJson<{ items: Array<{ itemId: string; kind: string; mockSeedForm: { contentType?: number } }> }>("data/synthetic/generated/pack.json");
    const letters = new Set(pack.items.filter((item) => item.kind === "document" && item.mockSeedForm.contentType === 7).map((item) => item.itemId));
    expect(attachments.some((attachment) => attachment.kind === "file" && attachment.contentItemId !== null && letters.has(attachment.contentItemId))).toBe(true);
    expect(attachments.some((attachment) => attachment.kind === "file" && attachment.isInline && attachment.mediaType?.startsWith("image/"))).toBe(true);
    expect(attachments.some((attachment) => attachment.kind === "attached_item")).toBe(true);
    expect(attachments.some((attachment) => attachment.kind === "link")).toBe(true);
  });

  it("holds a message from a government sender in Retail-facing", () => {
    expect(mail.some((record) => record.scope === "retail-facing" && governmentIds.has(mailForm(record).from.personId))).toBe(true);
  });

  it("holds the pack's CON-02 access plants, each in its owner's mailbox and naming who it is hidden from", () => {
    const expected = plants.accessPlants.filter((plant) => plant.targetConId === "CON-02");
    expect(expected.length).toBeGreaterThan(0);
    expect([engagers.has(plantOwner), engagers.has(plantHiddenFrom), plantOwner !== plantHiddenFrom]).toEqual([true, true, true]);
    for (const plant of expected) {
      const copies = mail.filter((record) => record.plant?.kind === "access-plant" && packItemIdOf(record.itemId) === plant.itemId);
      expect(copies.map((record) => [record.ownerUserId, record.plant?.hiddenFromUserId]), plant.itemId).toEqual([[plantOwner, plantHiddenFrom]]);
    }
    expect(distinctItems(mail.filter((record) => record.plant?.kind === "access-plant"))).toBe(expected.length);
  });

  it("holds two fault fixtures, at least one trap and at least one canary", () => {
    expect(mailSeed.records.filter(isFixture)).toHaveLength(2);
    expect(mail.filter((record) => record.plant?.kind === "injection-trap").length).toBeGreaterThanOrEqual(1);
    expect(mail.filter((record) => record.plant?.kind === "canary").length).toBeGreaterThanOrEqual(1);
  });
});

describe("T-SEED-03 calendar minimum counts", () => {
  const startOf = (record: SeedRecord) => Date.parse(`${(record.realInterfaceForm as { start: { dateTime: string } }).start.dateTime.slice(0, 19)}Z`);
  const endOf = (record: SeedRecord) => Date.parse(`${(record.realInterfaceForm as { end: { dateTime: string } }).end.dateTime.slice(0, 19)}Z`);
  const hasGovernment = (record: SeedRecord) => calendarForm(record).attendees.some((attendee) => governmentIds.has(attendee.personId));

  it("holds an ended event with government attendees and one that ended within the last hour of T", () => {
    expect(calendar.some((record) => endOf(record) < anchorT && hasGovernment(record))).toBe(true);
    expect(calendar.some((record) => endOf(record) <= anchorT && endOf(record) > anchorT - 3_600_000 && hasGovernment(record))).toBe(true);
  });

  it("holds an event with no government attendee", () => {
    expect(calendar.some((record) => !hasGovernment(record) && !governmentIds.has(calendarForm(record).organiser))).toBe(true);
  });

  it.each(["private", "confidential", "personal"])("holds a %s event", (marking) => {
    expect(calendar.some((record) => calendarForm(record).privacyMarking === marking)).toBe(true);
  });

  it("holds a series with one changed occurrence, a rescheduled event and a cancelled event", () => {
    const series = new Map<string, SeedRecord[]>();
    for (const record of calendar.filter((candidate) => calendarForm(candidate).seriesKey !== null)) {
      const key = String(calendarForm(record).seriesKey);
      series.set(key, [...(series.get(key) ?? []), record]);
    }
    const changed = [...series.values()].some((occurrences) => occurrences.length >= 2 && new Set(occurrences.map((record) => calendarForm(record).startOffsetMinutes)).size > 1);
    expect(changed).toBe(true);
    expect(calendar.some((record) => calendarForm(record).rescheduledFromOffsetMinutes !== null)).toBe(true);
    expect(calendar.some((record) => calendarForm(record).isCancelled)).toBe(true);
    expect(calendar.every((record) => endOf(record) - startOf(record) === calendarForm(record).durationMinutes * 60_000)).toBe(true);
  });

  it("holds the pack's CON-03 access plants, two fault fixtures and at least one canary", () => {
    const expected = plants.accessPlants.filter((plant) => plant.targetConId === "CON-03");
    expect(expected.length).toBeGreaterThan(0);
    for (const plant of expected) {
      const copies = calendar.filter((record) => record.plant?.kind === "access-plant" && packItemIdOf(record.itemId) === plant.itemId);
      expect(copies.map((record) => [record.ownerUserId, record.plant?.hiddenFromUserId]), plant.itemId).toEqual([[plantOwner, plantHiddenFrom]]);
    }
    expect(calendarSeed.records.filter(isFixture)).toHaveLength(2);
    expect(calendar.filter((record) => record.plant?.kind === "canary").length).toBeGreaterThanOrEqual(1);
  });
});
