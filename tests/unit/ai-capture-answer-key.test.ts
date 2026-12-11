// F-020 T012 (TS T-KEY-01; FR-034, SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06): the AI capture answer key is
// valid, complete and written before the text it describes. Every check counts the cases it ran and fails at 0.
// NOT covered here, by design: SYN-KEY-03 is a process item (a person checks the key is not hand-edited, F-036) and
// SYN-KEY-05 is the question set (F-028). The isolation of the key (SYN-KEY-06) is in
// tests/security/ai-capture-key-isolation.test.ts. Written before the key generator (T016): it fails until then.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import {
  AI_CONTRACTS, aiKey, aiLog, captureRowsById, userById, type AiKeyCase,
} from "../support/ai-capture-pack";
import { maySee, readJsonIfThere, recordsOf, rowsOf } from "../support/register-pack";

const PC_CHECKED_FIELDS = ["summary", "sentiment", "topics", "people", "organisations", "roles", "deadlines"];

function compileKeySchema() {
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictTypes: false, strictRequired: false });
  addFormats(ajv);
  ajv.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  return ajv.compile(JSON.parse(readFileSync(`${AI_CONTRACTS}/ai-capture-answer-key.schema.json`, "utf8")) as object);
}

const entries = (): AiKeyCase[] => aiKey().cases;
function ran(minimum: number, label: string): void {
  expect(entries().length, `${label}: cases checked`).toBeGreaterThanOrEqual(minimum);
}

describe("T-KEY-01 the key is valid and says what SYN-KEY-02 asks", () => {
  it("syn_key_02 validates against ai-capture-answer-key.schema.json and states this pack version", () => {
    ran(100, "key");
    const validate = compileKeySchema();
    expect(validate(aiKey()), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    expect(aiKey().packVersion).toBe(PACK_VERSION);
  });

  it("syn_key_02 each entry holds people, organisations, a role per person, topics, a sentiment and its commitments", () => {
    ran(100, "entries");
    for (const entry of entries()) {
      const truth = entry.groundTruth;
      for (const part of [truth.people, truth.organisations, truth.rolePerPerson, truth.topics, truth.commitments]) expect(Array.isArray(part), entry.caseId).toBe(true);
      expect(["positive", "neutral", "negative", "mixed"], entry.caseId).toContain(truth.sentiment);
      // A role names a person the entry lists.
      for (const { personId } of truth.rolePerPerson) expect(truth.people, entry.caseId).toContain(personId);
    }
  });

  it("syn_key_02 the hard-case flag and the trap flag of an entry are the plants' own", () => {
    const plants = readJsonIfThere<{ hardCases: Array<{ itemId: string; hardCase: string }>; injectionTraps: Array<{ itemId: string; trapId: string }> }>("data/synthetic/generated/plants.json")!;
    const rows = captureRowsById();
    const sourceOf = (itemId: string) => /^AAMkAD-(SRC-\d+)-U\d+$/.exec(String(rows.get(itemId)?.srih_sourcereference))?.[1];
    let checked = 0;
    for (const entry of entries().filter((candidate) => candidate.flags.some((flag) => ["sarcasm", "two-roles", "vague-date", "missing-context", "injection-trap"].includes(flag)))) {
      const source = sourceOf(entry.itemIds[0]);
      expect(source, `${entry.caseId} names a source item of the pack`).toBeDefined();
      const hard = plants.hardCases.find((plant) => plant.itemId === source)?.hardCase;
      const trap = plants.injectionTraps.find((plant) => plant.itemId === source)?.trapId;
      for (const kind of ["sarcasm", "two-roles", "vague-date", "missing-context"]) if (entry.flags.includes(kind)) expect(hard, entry.caseId).toBe(kind);
      if (entry.flags.includes("injection-trap")) expect(entry.plantIds, entry.caseId).toEqual([trap]);
      checked += 1;
    }
    expect(checked, "hard cases and traps checked").toBeGreaterThanOrEqual(90);
  });
});

describe("T-KEY-01 perUser: every user who holds an item has an expected proposal and its log rows", () => {
  it("syn_key_02 each owner of an item has a perUser entry, and each entry names a seeded user", () => {
    ran(100, "entries");
    const rows = captureRowsById();
    for (const entry of entries()) {
      const owners = entry.itemIds.map((itemId) => String(rows.get(itemId)?._srih_user_value));
      for (const owner of owners) expect(entry.perUser.map((user) => user.hubUserId), `${entry.caseId} ${owner}`).toContain(owner);
      for (const user of entry.perUser) expect(userById(user.hubUserId), `${entry.caseId} ${user.hubUserId}`).toBeDefined();
    }
  });

  it("fr_034 the expected log rows are the expected proposal, row for row, and each is closed by a scripted action", () => {
    ran(100, "entries");
    for (const entry of entries()) {
      for (const user of entry.perUser) {
        expect(user.expectedLogRows.map(({ field, suggestedValue }) => ({ field, value: suggestedValue })), `${entry.caseId} ${user.hubUserId}`).toEqual(user.expectedProposal);
        for (const row of user.expectedLogRows) {
          expect(["accepted", "edited", "rejected"], entry.caseId).toContain(row.actionOnConfirm);
          expect(row.actionOnDismiss, entry.caseId).toBe("rejected");
          expect(PC_CHECKED_FIELDS, entry.caseId).toContain(row.field);
        }
        expect(user.expectedProposal.length, entry.caseId).toBeLessThanOrEqual(52);
      }
    }
  });

  it("fr_022 PC-09: a user without the column profile is never expected to see a sentiment", () => {
    let withoutProfile = 0;
    for (const entry of entries()) {
      for (const user of entry.perUser) {
        if (userById(user.hubUserId)?.holdsColumnProfile !== false) continue;
        withoutProfile += 1;
        expect(user.expectedProposal.filter((row) => row.field === "sentiment"), `${entry.caseId} ${user.hubUserId}`).toEqual([]);
      }
    }
    expect(withoutProfile, "entries of a user without the profile").toBeGreaterThanOrEqual(1);
  });

  it("fr_020 a user whose role may not create commitments has every deadline row recorded as rejected", () => {
    const [showcase] = entries().filter((entry) => entry.flags.includes("showcase-b3"));
    expect(showcase, "CAP-C37").toBeDefined();
    // Roles that create business records (packages/access-model/role-rights.ts: `create` on business); the others create none.
    const withoutRight = showcase.perUser.filter((user) => !(userById(user.hubUserId)?.roles ?? []).some((role) => ["engager", "relationship_owner", "se_lead", "data_steward"].includes(role)));
    expect(withoutRight.length, "a user without the create right is in CAP-C37").toBeGreaterThanOrEqual(1);
    for (const user of withoutRight) {
      const deadlines = user.expectedLogRows.filter((row) => row.field === "deadlines");
      expect(deadlines.length, user.hubUserId).toBeGreaterThan(0);
      for (const row of deadlines) expect(row.actionOnConfirm, user.hubUserId).toBe("rejected");
    }
  });

  it("fr_005 PC-01: a person or organisation is in an expected proposal only if its own user may open it", () => {
    const registered = new Map([...recordsOf("contacts"), ...recordsOf("accounts")].map((record) => [String(record.mockSeedForm.contactid ?? record.mockSeedForm.accountid), record.mockSeedForm]));
    let rowsChecked = 0;
    for (const entry of entries()) {
      for (const user of entry.perUser) {
        const seeded = userById(user.hubUserId)!;
        for (const row of user.expectedProposal.filter((candidate) => ["people", "organisations"].includes(candidate.field))) {
          const record = registered.get(row.value);
          expect(record, `${entry.caseId} ${row.field} ${row.value} is a register record`).toBeDefined();
          expect(maySee(seeded as never, record!), `${entry.caseId} ${user.hubUserId} ${row.value}`).toBe(true);
          rowsChecked += 1;
        }
      }
    }
    expect(rowsChecked, "person and organisation rows checked").toBeGreaterThan(100);
  });

  it("fr_005 PC-03 and PC-04: every expected role is active on the side of its person, every expected topic is active", () => {
    const roles = new Map(rowsOf("srih_roles").map((row) => [String(row.srih_roleid), row]));
    const topics = new Map(rowsOf("srih_topics").map((row) => [String(row.srih_topicid), row]));
    let checked = 0;
    for (const entry of entries()) {
      for (const user of entry.perUser) {
        for (const row of user.expectedProposal.filter((candidate) => candidate.field === "roles")) {
          const { role } = JSON.parse(row.value) as { person: string; role: string };
          expect(roles.get(role)?.statecode, `${entry.caseId} role ${role} exists and is active`).toBe(0);
          expect(roles.get(role)?.srih_side, `${entry.caseId} role side`).toBe("stakeholder");
          checked += 1;
        }
        for (const row of user.expectedProposal.filter((candidate) => candidate.field === "topics")) {
          expect(topics.get(row.value)?.srih_active, `${entry.caseId} topic ${row.value}`).toBe(true);
          checked += 1;
        }
      }
    }
    expect(checked, "role and topic rows checked").toBeGreaterThan(100);
  });
});

describe("T-KEY-01 SYN-KEY-01 the key is written before the text of each case", () => {
  it("syn_key_01 the log lists every case once, with its key entry numbered before its text", () => {
    ran(100, "entries");
    const log = aiLog();
    expect(log.cases.map((entry) => entry.caseId).sort()).toEqual(entries().map((entry) => entry.caseId).sort());
    for (const logged of log.cases) expect(logged.entryNumber, logged.caseId).toBeLessThan(logged.textNumber);
  });

  it("syn_key_04 the key step is the first step of the log and the items step the second", () => {
    expect(aiLog().entries.map((entry) => [entry.order, entry.step])).toEqual([[1, "ai-capture-answer-key"], [2, "ai-capture-items"]]);
    expect(aiLog().packVersion).toBe(aiKey().packVersion);
  });
});
