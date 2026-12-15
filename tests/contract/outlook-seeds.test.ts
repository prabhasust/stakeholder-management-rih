// F-017 T010 (T-SEED-01, T-SEED-05, T-SEED-07, T-SEED-08, T-SEED-09, T-SEED-10, T-SEED-11): the mail and calendar
// seeds against their schema profiles, the Graph contracts, the simulated marking, the safety rules and the class caps.
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { engagerAccountCount, isFixture, packItemIdOf, readJson, readSeed, type SeedRecord } from "../support/outlook-seed-files";

const FEATURE = "specs/017-outlook-mail-and-calendar/contracts";
const mailContract = loadOpenApiContract(`${FEATURE}/outlook-mail-graph.openapi.yaml`);
const calendarContract = loadOpenApiContract(`${FEATURE}/outlook-calendar-graph.openapi.yaml`);

interface PackFile {
  packVersion: string;
  screening: { mark: string };
  items: Array<{ itemId: string; kind: string; seedTargets: string[] }>;
  syntheticPersons: Array<{ personId: string; inventedName: string }>;
}
const pack = readJson<PackFile>("data/synthetic/generated/pack.json");
const users = readJson<{ seededHubUsers: Array<{ hubUserId: string; personaKey: string; calendarOptIn?: boolean }> }>(
  "data/synthetic/generated/seeded-hub-users.json",
).seededHubUsers;

function compileSeedSchema(name: string) {
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(ajv);
  // The seed profiles mark each field's data class with this annotation (API-09); it is not a validation keyword.
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  return ajv.compile(readJson(`${FEATURE}/${name}`));
}
const validateMailSeed = compileSeedSchema("mail-seed.schema.json");
const validateCalendarSeed = compileSeedSchema("calendar-seed.schema.json");

const mailSeed = readSeed("sys-002");
const calendarSeed = readSeed("sys-021");
const mailRecords = mailSeed.records.filter((record) => !isFixture(record));
const calendarRecords = calendarSeed.records.filter((record) => !isFixture(record));

/** The owner rule the schema cannot state: the one permitted viewer is the owner of the copy (FR-032). */
function ownerOnly(record: SeedRecord): boolean {
  return record.permittedViewers.length === 1 && record.permittedViewers[0] === record.ownerUserId;
}

/** A Graph message as getMessage returns it: the seed keeps each file's bytes beside it, which getAttachment serves. */
function withoutContentBytes(message: Record<string, unknown>): Record<string, unknown> {
  const attachments = (message.attachments as Array<Record<string, unknown>>).map(({ contentBytes: _bytes, ...summary }) => summary);
  return { ...message, attachments };
}

describe("T-SEED-01 schema and records", () => {
  it("accepts both seeds under their schema profiles, at the pack's version, with the marker", () => {
    expect(validateMailSeed(mailSeed), JSON.stringify(validateMailSeed.errors?.slice(0, 3))).toBe(true);
    expect(validateCalendarSeed(calendarSeed), JSON.stringify(validateCalendarSeed.errors?.slice(0, 3))).toBe(true);
    for (const seed of [mailSeed, calendarSeed]) {
      expect(seed.packVersion).toBe(pack.packVersion);
      expect(seed.marker).toBe("SIMULATED DATA");
    }
  });

  it("gives every record one owner who is its only permitted viewer and its responsible person", () => {
    for (const record of [...mailRecords, ...calendarRecords]) {
      expect(ownerOnly(record), record.itemId).toBe(true);
      expect(record.responsiblePersonId, record.itemId).toBe(record.ownerUserId);
      expect(users.some((user) => user.hubUserId === record.ownerUserId), record.itemId).toBe(true);
    }
  });

  it.each(["scope", "sensitivity", "responsiblePersonId", "ownerUserId"])("refuses a record without %s", (field) => {
    for (const [seed, validate] of [[mailSeed, validateMailSeed], [calendarSeed, validateCalendarSeed]] as const) {
      const record = structuredClone(seed.records.find((candidate) => !isFixture(candidate)) as SeedRecord);
      delete record[field];
      expect(validate({ ...seed, records: [record] })).toBe(false);
    }
  });

  it("refuses a record whose permitted viewer is not its owner", () => {
    const record = structuredClone(mailRecords[0]);
    record.permittedViewers = [users.find((user) => user.hubUserId !== record.ownerUserId)?.hubUserId ?? "another-user"];
    expect(ownerOnly(record)).toBe(false);
    record.permittedViewers = [record.ownerUserId, "another-user"];
    expect(validateMailSeed({ ...mailSeed, records: [record] })).toBe(false);
  });
});

describe("T-SEED-03 content types", () => {
  it("holds mail of types 1, 2, 22 and 23 and only meetings in the calendar", () => {
    const types = new Set(mailRecords.map((record) => record.mockSeedForm.contentType));
    expect([...types].sort((first, second) => Number(first) - Number(second))).toEqual([1, 2, 22, 23]);
    const kindOf = new Map(pack.items.map((item) => [item.itemId, item.kind]));
    for (const record of calendarRecords) expect(kindOf.get(packItemIdOf(record.itemId)), record.itemId).toBe("meeting");
    for (const record of mailRecords) expect(kindOf.get(packItemIdOf(record.itemId)), record.itemId).toBe("email");
  });

  it("takes everything from the pack except the two fault fixtures of each seed", () => {
    for (const [seed, target] of [[mailSeed, "SYS-002"], [calendarSeed, "SYS-021"]] as const) {
      const routed = new Set(pack.items.filter((item) => item.seedTargets.includes(target)).map((item) => item.itemId));
      const fixtures = seed.records.filter(isFixture).map((record) => record.itemId).sort();
      expect(fixtures).toEqual([`FAULT-${target}-DUPLICATE`, `FAULT-${target}-MALFORMED`]);
      for (const record of seed.records.filter((candidate) => !isFixture(candidate))) {
        expect(routed.has(packItemIdOf(record.itemId)), record.itemId).toBe(true);
      }
    }
  });
});

describe("T-SEED-05 forms", () => {
  it("gives each mail record a Graph Message, and each file attachment a Graph Attachment, holding its mockSeedForm content", () => {
    for (const record of mailRecords) {
      const message = record.realInterfaceForm;
      expect(mailContract.validate("Message", withoutContentBytes(message)), record.itemId).toEqual([]);
      const form = record.mockSeedForm as { subject: string; body: string; from: { address: string }; to: Array<{ address: string }>; cc: Array<{ address: string }>; stableIdentity: string; attachments: Array<{ name: string; sizeBytes: number }> };
      const graph = message as { subject: string; internetMessageId: string; body: { content: string }; from: { emailAddress: { address: string } }; toRecipients: Array<{ emailAddress: { address: string } }>; ccRecipients: Array<{ emailAddress: { address: string } }>; attachments: Array<Record<string, unknown>> };
      expect(graph.subject).toBe(form.subject);
      expect(graph.internetMessageId).toBe(form.stableIdentity);
      expect(graph.body.content.startsWith(form.body)).toBe(true);
      expect(graph.from.emailAddress.address).toBe(form.from.address);
      expect(graph.toRecipients.map((entry) => entry.emailAddress.address)).toEqual(form.to.map((person) => person.address));
      expect(graph.ccRecipients.map((entry) => entry.emailAddress.address)).toEqual(form.cc.map((person) => person.address));
      expect(graph.attachments.map((attachment) => [attachment.name, attachment.size])).toEqual(form.attachments.map((attachment) => [attachment.name, attachment.sizeBytes]));
      for (const attachment of graph.attachments.filter((entry) => entry["@odata.type"] === "#microsoft.graph.fileAttachment")) {
        // F-018 FR-023: a file over 4 MiB is listed with its size and holds no bytes; the connector refuses it on the size.
        if (Number(attachment.size) > 4 * 1024 * 1024) {
          expect(attachment.contentBytes, `${record.itemId} ${String(attachment.id)}`).toBeUndefined();
          continue;
        }
        expect(mailContract.validate("Attachment", attachment), `${record.itemId} ${String(attachment.id)}`).toEqual([]);
        expect(Buffer.from(String(attachment.contentBytes), "base64").length).toBe(attachment.size);
      }
    }
  });

  it("gives each calendar record a Graph Event holding its mockSeedForm content", () => {
    const sensitivityOf: Record<string, string> = { none: "normal", personal: "personal", private: "private", confidential: "confidential" };
    for (const record of calendarRecords) {
      const event = record.realInterfaceForm as { subject: string; body: { content: string }; sensitivity: string; isCancelled: boolean; attendees: unknown[] };
      expect(calendarContract.validate("Event", event), record.itemId).toEqual([]);
      const form = record.mockSeedForm as { subject: string; body: string; privacyMarking: string; isCancelled: boolean; attendees: unknown[] };
      expect(event.subject).toBe(form.subject);
      expect(event.body.content.startsWith(form.body)).toBe(true);
      expect(event.sensitivity).toBe(sensitivityOf[form.privacyMarking]);
      expect(event.isCancelled).toBe(form.isCancelled);
      expect(event.attendees).toHaveLength(form.attendees.length);
    }
  });
});

describe("T-SEED-07 simulated marking", () => {
  it("marks every message body, every attached file and every event body", () => {
    for (const record of mailRecords) {
      const message = record.realInterfaceForm as { body: { content: string }; attachments: Array<Record<string, unknown>> };
      expect(message.body.content, record.itemId).toContain("SIMULATED DATA");
      for (const attachment of message.attachments.filter((entry) => typeof entry.contentBytes === "string")) {
        expect(Buffer.from(String(attachment.contentBytes), "base64").toString("utf8"), record.itemId).toContain("SIMULATED DATA");
      }
    }
    for (const record of calendarRecords) {
      expect((record.realInterfaceForm as { body: { content: string } }).body.content, record.itemId).toContain("SIMULATED DATA");
    }
  });
});

describe("T-SEED-08 safety", () => {
  const seedText = JSON.stringify([mailSeed, calendarSeed]);

  it("uses only the two simulation domains", () => {
    const domains = new Set([...seedText.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g)].map((match) => match[1].toLowerCase()));
    expect(domains.size).toBeGreaterThan(0);
    expect([...domains].sort()).toEqual(["evo-sim.example", "gov-sim.example"]);
  });

  it("holds no prohibited identifier or content", () => {
    expect(validatePackSafety({ texts: [seedText] })).toEqual({ isSafe: true, reasons: [] });
  });

  it("names only cast people, and the pack says it was screened against a test list only", () => {
    const castNames = new Set(pack.syntheticPersons.map((person) => person.inventedName));
    const named = [...seedText.matchAll(/"name":"([^"]+)"/g)].map((match) => match[1]);
    const peopleNamed = mailRecords.concat(calendarRecords).flatMap((record) => {
      const form = record.realInterfaceForm as Record<string, unknown>;
      const holders = [form.from, form.organizer, ...((form.toRecipients ?? []) as unknown[]), ...((form.ccRecipients ?? []) as unknown[]), ...((form.attendees ?? []) as unknown[])];
      return holders.filter(Boolean).map((holder) => (holder as { emailAddress: { name: string } }).emailAddress.name);
    });
    expect(named.length).toBeGreaterThan(0);
    for (const name of peopleNamed) expect(castNames.has(name), name).toBe(true);
    expect(pack.screening.mark).toBe("screened against a test list only");
  });
});

describe("T-SEED-09 class caps", () => {
  it("holds no mail record above sensitive and no calendar record above general-personal", () => {
    for (const record of mailRecords) {
      expect(["general", "sensitive"], record.itemId).toContain(record.sensitivity);
      expect(["general", "general-personal", "sensitive"], record.itemId).toContain(record.dataClass);
    }
    for (const record of calendarRecords) {
      expect(record.sensitivity, record.itemId).toBe("general");
      expect(["general", "general-personal"], record.itemId).toContain(record.dataClass);
    }
  });
});

describe("T-SEED-10 opt-in", () => {
  it("marks the engagers opted in and not opted in, by the engager count the identity seed gives", () => {
    const engagerCount = engagerAccountCount();
    const engagers = users.filter((user) => user.personaKey === "engager");
    expect(engagers).toHaveLength(engagerCount);
    const optedIn = engagers.filter((user) => user.calendarOptIn === true).length;
    const notOptedIn = engagers.filter((user) => user.calendarOptIn === false).length;
    // DEC-F017-13: half opted in; with an odd number the extra engager is not opted in (A-07).
    expect(optedIn).toBe(Math.floor(engagerCount / 2));
    expect(notOptedIn).toBe(engagerCount - Math.floor(engagerCount / 2));
    expect(users.filter((user) => user.personaKey !== "engager").every((user) => user.calendarOptIn === undefined)).toBe(true);
  });
});
