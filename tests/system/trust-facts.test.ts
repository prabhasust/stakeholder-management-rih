// F-050 T013 part A (TS-05; FR-017, FR-018, FS-ACC-03, T-03, T-04): the trust facts on the record views, on the started
// system, as each seeded user of the design-system answer key. The key is compared, never computed here. The register
// list page is checked at its largest size against F-014's reply limit.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sharedJobTriggers } from "../../mocks/scenario-engine/target-map";
import { designSystemKey, type TrustEntry } from "../helpers/design-system-key";
import { callBackend, contractErrors, recordDoor } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { profileWithout } from "../support/profile-without";
import { registerDoors } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const tokens = new Map<string, string>();
async function tokenOf(user: string): Promise<string> {
  if (!tokens.has(user)) tokens.set(user, await system.tokenFor(user));
  return tokens.get(user) as string;
}

/**
 * The person row of an internal person: the key names them by hub user id (the pack's directory account), the door by
 * the person's own id, so the list's internal people are searched for the card with that hub user.
 */
async function internalPersonId(token: string, hubUserId: string): Promise<string> {
  // The person exists only after F-009's directory sync has run once; it is started here and awaited by polling the list.
  if (!syncStarted) syncStarted = sharedJobTriggers.trigger("internal-people-sync");
  for (let attempt = 0; attempt < 50; attempt++) {
    const list = await registerDoors.listStakeholders(system, token, { kind: "person", personType: "internal", pageSize: 100 });
    const card = (list.body.cards as Array<{ id: string; hubUser?: string }>).find((candidate) => candidate.hubUser === hubUserId);
    if (card) return card.id;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return hubUserId;
}
let syncStarted = false;

/** The trust object the door gives for one key entry: the F-013 door for work records, F-014's for a person. */
async function trustOf(entry: TrustEntry): Promise<{ status: number; trust?: Record<string, unknown>; text: string }> {
  const token = await tokenOf(entry.seededUser);
  const prefix = entry.record.slice(0, 8);
  const reply = prefix === "5eed0006" ? await recordDoor(system, token, "issue", entry.record, ["title"])
    : prefix === "5eed0003" ? await recordDoor(system, token, "interaction", entry.record, ["subject"])
      : await registerDoors.getPersonRecord(system, token, entry.caseId === "DS-INT-1" ? await internalPersonId(token, entry.record) : entry.record);
  // The seeded titles name their own case ("... retail-facing general"), so the leak scan below leaves the name fields out.
  const { displayName: _name, fields: _fields, details: _details, ...rest } = reply.body ?? {};
  return { status: reply.status, trust: reply.body?.trust, text: JSON.stringify(rest) };
}

/** A case the key marks AI-suggested has a field list no stored column holds (implementation-notes T012), so no merged door sends it. */
const isAiCase = (entry: TrustEntry) => entry.trustStrip.aiSuggestedFields.length > 0;

describe("TS-05 the trust facts equal the answer key", () => {
  it("fr_017 the key holds trust cases for every source a merged record can have, every sensitivity and four seeded users", () => {
    // `imported` has no seeded record: no pack record is written by a migration batch (F-033), so the unit test covers it.
    const entries = designSystemKey().trust;
    expect(new Set(entries.map((entry) => entry.trustStrip.source))).toEqual(new Set(["hub", "directory", "email", "calendar"]));
    expect(new Set(entries.map((entry) => entry.trustStrip.sensitivity))).toEqual(new Set(["general", "sensitive", "restricted"]));
    // The AI-suggested cases are drafts, listed for their owner only (F-016 FR-020), who need not be one of the four.
    expect(new Set(entries.filter((entry) => !isAiCase(entry)).map((entry) => entry.seededUser)).size).toBe(4);
  });

  it("fr_017 for every seeded user and trust case, the record view's trust equals the key", async () => {
    for (const entry of designSystemKey().trust.filter((candidate) => !isAiCase(candidate))) {
      const label = `${entry.caseId} ${entry.seededUser}`;
      const seen = await trustOf(entry);
      expect(seen.status, label).toBe(200);
      expect(seen.trust, label).toMatchObject({
        whoCanSee: entry.trustStrip.whoCanSee, source: entry.trustStrip.source, checked: entry.trustStrip.checked,
        unverified: entry.trustStrip.unverified, aiSuggestedFields: entry.trustStrip.aiSuggestedFields, sourceLink: null,
      });
      expect(Object.keys(seen.trust!).sort(), label).toEqual(["aiSuggestedFields", "checked", "source", "sourceLink", "unverified", "whoCanSee"]);
    }
  }, 300_000);

  it("fr_018 an AI-suggested capture item has the key's source, and no merged door sends an AI-suggested field", async () => {
    // The key's AI field list is test material for the strip; the contract says every merged door sends [] (TrustFacts).
    for (const entry of designSystemKey().trust.filter(isAiCase)) {
      const seen = await trustOf(entry);
      expect(seen.status, entry.caseId).toBe(200);
      expect(seen.trust, entry.caseId).toMatchObject({ source: entry.trustStrip.source, aiSuggestedFields: [], sourceLink: null });
    }
  }, 120_000);

  it("fr_017 the F-014 person view, organisation view and card each carry trust that matches the contract", async () => {
    const entry = designSystemKey().trust.find((candidate) => candidate.caseId === "DS-UNV-1")!;
    const token = await tokenOf(entry.seededUser);
    const person = await registerDoors.getPersonRecord(system, token, entry.record);
    expect(person.body.trust).toMatchObject({ checked: "not-checked", unverified: true });
    const list = await registerDoors.listStakeholders(system, token, { kind: "person", pageSize: 100 });
    expect(list.status).toBe(200);
    const card = (list.body.cards as Array<{ id: string; trust: Record<string, unknown> }>).find((candidate) => candidate.id === entry.record);
    expect(card?.trust).toMatchObject({ checked: "not-checked", unverified: true, whoCanSee: entry.trustStrip.whoCanSee });
  });

  it("fr_017 with the trustStrip setting removed every record gets the fallback phrase", async () => {
    const other = await startSystem({ write: () => undefined, profilePath: profileWithout("trustStrip") });
    try {
      const entry = designSystemKey().trust.find((candidate) => candidate.caseId === "DS-TRUST-1")!;
      const reply = await recordDoor(other, await other.tokenFor(entry.seededUser), "issue", entry.record, ["title"]);
      expect(reply.status).toBe(200);
      expect(reply.body.trust.whoCanSee).toBe("Only people with access to these records can see this.");
    } finally {
      await other.stop();
    }
  }, 180_000);

  it("nfr_ai_06 no reply body holds a scope code or the word scope, in any case", async () => {
    for (const entry of designSystemKey().trust) {
      const seen = await trustOf(entry);
      expect(seen.text, `${entry.caseId} ${entry.seededUser}`).not.toMatch(/scope|"network"|retail-facing|hub-wide/i);
    }
  }, 300_000);

  it("fr_017 the F-013 reply matches its contract, trust included", async () => {
    const entry = designSystemKey().trust.find((candidate) => candidate.caseId === "DS-TRUST-1")!;
    const reply = await recordDoor(system, await tokenOf(entry.seededUser), "issue", entry.record, ["title"]);
    expect(contractErrors("RecordView", reply.body)).toEqual([]);
  });
});

describe("TS-05 the register list page at its largest size", () => {
  it("fr_017 a page of up to 100 cards, each with trust, stays inside the reply limit and returns every card", async () => {
    // The register door declares no reply limit of its own (F-014), so the test uses 1 MiB and says so (implementation-notes T013).
    const limit = 1024 * 1024;
    const token = await tokenOf(designSystemKey().trust[0].seededUser);
    const reply = await registerDoors.listStakeholders(system, token, { pageSize: 100 });
    expect(reply.status).toBe(200);
    expect(reply.text.length).toBeLessThan(limit);
    const cards = reply.body.cards as Array<{ trust: { whoCanSee: string } }>;
    expect(cards.length).toBeGreaterThan(0);
    expect(cards.length).toBeLessThanOrEqual(100);
    for (const card of cards) expect(card.trust.whoCanSee.length).toBeLessThanOrEqual(200);
  });

  it("fr_017 a full page of 100 cards each with a 200-character phrase is still inside the limit", () => {
    const card = { id: "5eed0002-0000-4000-8000-000000005001", kind: "person", displayName: "x".repeat(200), positionTitle: "y".repeat(200),
      organisation: { id: "5eed0001-0000-4000-8000-000000005001", name: "z".repeat(200) }, lastContact: "2026-11-27", primaryOwner: { id: "u", displayName: "n".repeat(200) },
      sensitivity: "restricted", archived: false, unverified: false,
      trust: { whoCanSee: "w".repeat(200), source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] } };
    const page = JSON.stringify({ cards: Array.from({ length: 100 }, () => card), pageSize: 100 });
    expect(page.length).toBeLessThan(1024 * 1024);
  });
});

describe("T-04 a request without a token is refused", () => {
  it("fr_017 the person door answers 401 and no trust", async () => {
    const reply = await callBackend(system, undefined, "GET", "/api/v1/register/people/5eed0002-0000-4000-8000-000000005001");
    expect(reply.status).toBe(401);
    expect(reply.text).not.toMatch(/whoCanSee/);
  });
});
