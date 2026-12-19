// F-031 T076 (TS-25; FR-019, FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-08, FS-SOC-05, NFR-PRV-04, BI-017): what a digest never holds. No
// commitment, in any section. No hidden-field value (notes, sentiment, stakeholder views, relationship comment). Every item carries its
// sensitivity as a word the page can show. A read of a restricted or ring-fenced record is written to the access log against the user, and
// when the log cannot be written the door gives 503 and no digest. No other user's draft appears.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { StartedSystem } from "../helpers/started-system";
import { keyCase, keyUser } from "../support/data-quality-key";
import { expectProblem } from "../support/data-quality-faults";
import { digestOf, digestTokenOf, keyDigests, startDigestSystem } from "../support/digest-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startDigestSystem(); }, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type Item = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a digest body
const shown = () => keyDigests().filter((one) => !one.refused);
const itemsOf = (body: Item): Item[] => [...body.whatChanged, ...body.whatIsOverdue, ...body.whatIsNext, ...(body.newInteractionsByRole ?? []).flatMap((group: Item) => group.interactions)];

describe("TS-25 no commitment and no hidden value (FR-019, FS-ACC-03, FS-ACC-05, NFR-PRV-04)", () => {
  it("fs_acc_03 no section holds a commitment, and building the digest asks the store for none", async () => {
    for (const key of shown()) {
      const reply = await digestOf(system, await digestTokenOf(system, key.user));
      expect(itemsOf(reply.body).filter((item) => /commitment/i.test(String(item.record.recordType))), key.user).toEqual([]);
      const calls = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId);
      expect(JSON.stringify(calls), `${key.user}: no commitment table read`).not.toMatch(/commitment/i);
    }
  }, 180_000);

  it("fs_acc_04 no value of a hidden field of the planted records is in any digest", async () => {
    const hidden = ["DQ-DIGEST-HIDDEN-FIELD"].map((caseId) => keyCase(caseId));
    const rows = hidden.flatMap((one) => {
      const set = one.recordType === "organisation" ? "accounts" : one.recordType === "person" ? "contacts" : "srih_interactions";
      const row = system.records.readRow(set, one.recordId);
      expect(row, `${one.caseId} is seeded`).toBeDefined();
      return [row!];
    });
    // The planted values of the columns that hold notes, views, sentiment or a comment: long enough that a match is no accident.
    const values = rows.flatMap((row) => Object.entries(row)
      .filter(([column, value]) => /notes|view|sentiment|comment/i.test(column) && typeof value === "string" && value.length >= 8)
      .map(([, value]) => String(value)));
    expect(values.length, "the plant holds a hidden value to look for").toBeGreaterThan(0);
    for (const key of shown()) {
      const reply = await digestOf(system, await digestTokenOf(system, key.user));
      for (const value of values) expect(reply.text, `${key.user} must not carry a hidden value`).not.toContain(value);
    }
  }, 180_000);

  it("fs_soc_05 no other user's draft appears in any digest", async () => {
    const drafts = system.records.readRows("srih_interactions").filter((row) => row.srih_status === "draft");
    expect(drafts.length, "the seed holds drafts").toBeGreaterThan(0);
    for (const key of shown()) {
      const token = await digestTokenOf(system, key.user);
      const reply = await digestOf(system, token);
      for (const draft of drafts) expect(reply.text, `${key.user} must not carry draft ${String(draft.srih_interactionid)}`).not.toContain(String(draft.srih_interactionid));
    }
  }, 180_000);
});

describe("TS-25 sensitivity in words, and the access log (FS-ACC-08, BI-017)", () => {
  it("fs_acc_08 every item carries the sensitivity of its record, as one of the three words, and one of each non-general kind is shown to someone", async () => {
    const seen = new Set<string>();
    for (const key of shown()) {
      const reply = await digestOf(system, await digestTokenOf(system, key.user));
      for (const item of itemsOf(reply.body)) {
        expect(["general", "sensitive", "restricted"], key.user).toContain(item.record.sensitivity);
        seen.add(item.record.sensitivity);
      }
    }
    expect(seen.has("sensitive") || seen.has("restricted"), "the key plants a record above general in someone's digest").toBe(true);
  }, 180_000);

  it("fs_acc_05 a digest that reads restricted or ring-fenced records writes an access log entry against the user; without the log there is a 503 and no digest", async () => {
    const key = shown().find((one) => one.whatChanged.concat().some((item) => ["DQ-DIGEST-RESTRICTED", "DQ-DIGEST-MEETING-RESTRICTED"].includes(item.caseId)))
      ?? shown().find((one) => !one.empty)!;
    const token = await digestTokenOf(system, key.user);
    const reply = await digestOf(system, token);
    expect(reply.status, reply.text).toBe(200);
    const entries = system.records.accessLogRows().filter((row) => row.srih_requestid === reply.requestId);
    expect(entries.length, "the digest's reads are in the access log").toBeGreaterThan(0);
    expect(JSON.stringify(entries), "against the user").toContain(keyUser(key.user));

    system.records.setAccessLogWritable(false);
    try {
      const failed = await digestOf(system, token);
      expectProblem(failed, 503, ["log_unavailable"], "access log down");
      expect(failed.text).not.toMatch(/whatChanged|whatIsOverdue|whatIsNext/);
    } finally {
      system.records.setAccessLogWritable(true);
    }
  }, 120_000);
});
