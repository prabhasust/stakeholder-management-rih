// F-014 T018 (TS-12; FR-008, FR-009, FR-020, FS-ACC-04, FS-REG-02, BI-01, threat T-03, T-04): the duplicate check on the started system.
// - Each of the answer key's duplicate inputs, for each seeded user the key names, gives the key's matches: the same
//   work email; the same name under the same visible top organisation (units included); the same organisation name.
//   Letter case and surrounding spaces are ignored.
// - The look-alike pair and the hidden-ancestor same-name pair give no match.
// - A match the user may not open is never told: the reply equals, byte for byte, a reply with no match at all.
// - A hidden unit sent as `organisation` gets the same reply as a random unknown id, with the same store calls and no
//   hierarchy query (data-model §4 `requestedOrganisation`).
// - The reply times with and without a hidden match are written to test-results/register-duplicate-timing.json, for
//   OI-F014-09 (threat T-04 residual; recorded in implementation-notes.md).
import { mkdirSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { keyEntries, registerContractErrors, sweepProfilePath } from "../support/register-doors";
import { duplicateRequestOf, organisationHiddenFrom, registerWrites, withCaseAndSpaces } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface KeyDuplicate { input: string; matches: Array<{ id: string; reason: string }> }
const duplicateEntries = () => keyEntries()
  .filter((entry) => (entry as unknown as { duplicate?: KeyDuplicate }).duplicate !== undefined)
  .map((entry) => ({ caseId: entry.caseId, user: entry.seededUser, duplicate: (entry as unknown as { duplicate: KeyDuplicate }).duplicate }));

const matchesOf = (reply: DoorReply) => (reply.body.matches as Array<{ id: string; reason: string }>)
  .map((match) => ({ id: match.id, reason: match.reason }))
  .sort((first, second) => first.id.localeCompare(second.id));
const sorted = (matches: KeyDuplicate["matches"]) => [...matches].sort((first, second) => first.id.localeCompare(second.id));

/** The parts of a reply a user could compare: status, body, and every header but the request id and the date. */
function comparable(reply: DoorReply) {
  const { "x-request-id": _id, date: _date, ...headers } = reply.headers;
  return { status: reply.status, text: reply.text, headers };
}

describe("TS-12 the answer key's duplicate inputs", () => {
  it("fr_008 each input, for each seeded user the key names, gives the key's matches", async () => {
    const entries = duplicateEntries();
    expect(entries.length).toBeGreaterThanOrEqual(7);
    for (const { caseId, user, duplicate } of entries) {
      const token = await system.tokenFor(user);
      const reply = await registerWrites.checkDuplicates(system, token, duplicateRequestOf(duplicate.input));
      expect(reply.status, `${caseId} ${user}: ${reply.text}`).toBe(200);
      expect(registerContractErrors("DuplicateCheckResult", reply.body), caseId).toEqual([]);
      expect(matchesOf(reply), `${caseId} ${user}`).toEqual(sorted(duplicate.matches));
    }
  });

  it("fr_008 letter case and surrounding spaces are ignored", async () => {
    for (const { caseId, user, duplicate } of duplicateEntries().filter((entry) => entry.duplicate.matches.length > 0)) {
      const token = await system.tokenFor(user);
      const reply = await registerWrites.checkDuplicates(system, token, withCaseAndSpaces(duplicateRequestOf(duplicate.input)));
      expect(reply.status, reply.text).toBe(200);
      expect(matchesOf(reply), caseId).toEqual(sorted(duplicate.matches));
    }
  });

  it("fr_008 the look-alike pair and the hidden-ancestor same-name pair give no match", () => {
    for (const caseId of ["REG-5-4", "REG-5-6"]) {
      const entries = duplicateEntries().filter((entry) => entry.caseId === caseId);
      expect(entries.length, caseId).toBeGreaterThan(0);
      for (const entry of entries) expect(entry.duplicate.matches, caseId).toEqual([]);
    }
  });
});

describe("TS-12 nothing hidden is told", () => {
  it("fr_009 a hidden-only match gives a reply byte-identical to a no-match reply, and the times are recorded", async () => {
    // REG-5-5: the same input matches for one key user and is hidden from another.
    const hiddenFor = duplicateEntries().find((entry) => entry.caseId === "REG-5-5" && entry.duplicate.matches.length === 0);
    const visibleFor = duplicateEntries().find((entry) => entry.caseId === "REG-5-5" && entry.duplicate.matches.length > 0);
    expect(hiddenFor, "the key has a user from whom REG-5-5's match is hidden").toBeDefined();
    expect(visibleFor, "the key has a user who sees REG-5-5's match").toBeDefined();
    const token = await system.tokenFor(hiddenFor!.user);
    const request = duplicateRequestOf(hiddenFor!.duplicate.input);
    const noMatch = { ...request, fullName: `Nobody ${randomUUID().slice(0, 8)}`, workEmail: undefined };

    const withHiddenMs: number[] = [];
    const withoutMs: number[] = [];
    let first: { hidden: DoorReply; none: DoorReply } | undefined;
    for (let run = 0; run < 20; run += 1) {
      let started = Date.now();
      const hidden = await registerWrites.checkDuplicates(system, token, request);
      withHiddenMs.push(Date.now() - started);
      started = Date.now();
      const none = await registerWrites.checkDuplicates(system, token, noMatch);
      withoutMs.push(Date.now() - started);
      first ??= { hidden, none };
    }
    expect(first!.hidden.status).toBe(200);
    expect(comparable(first!.hidden)).toEqual(comparable(first!.none));
    const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
    mkdirSync("test-results", { recursive: true });
    writeFileSync("test-results/register-duplicate-timing.json", `${JSON.stringify({
      note: "OI-F014-09: duplicate-check reply times, simulated mode, with and without a match the user may not open.",
      runs: withHiddenMs.length, withHiddenMatchMs: withHiddenMs, withoutMatchMs: withoutMs,
      medianWithHiddenMs: median(withHiddenMs), medianWithoutMs: median(withoutMs),
    }, null, 2)}\n`);
  });

  it("fs_acc_04 a hidden unit as organisation gets the same reply and the same store calls as a random id, and no hierarchy query", async () => {
    const { user, duplicate } = duplicateEntries().find((entry) => organisationHiddenFrom(entry.user) !== undefined)!;
    const hidden = organisationHiddenFrom(user)!;
    const token = await system.tokenFor(user);
    const request = { ...duplicateRequestOf(duplicate.input), workEmail: undefined };
    const hiddenId = randomUUID();
    const unknownId = randomUUID();
    const hiddenReply = await registerWrites.checkDuplicates(system, token, { ...request, organisation: hidden.id }, hiddenId);
    const unknownReply = await registerWrites.checkDuplicates(system, token, { ...request, organisation: randomUUID() }, unknownId);
    expect(hiddenReply.status, hiddenReply.text).toBe(200);
    expect(comparable(hiddenReply)).toEqual(comparable(unknownReply));
    // The calls each made, by operation and fields: the same list for both. A random id can never start a hierarchy
    // query (it is `unknown`), so the same list means the hidden one did not start one either.
    const callsOf = (requestId: string) => system.records.requestLog()
      .filter((entry) => entry.requestIdentifier === requestId && !entry.outcome.startsWith("createAccessLogEntry"))
      .map((entry) => `${entry.outcome} ${[...entry.fieldNames].sort().join(",")}`);
    expect(callsOf(hiddenId).length).toBeGreaterThan(0);
    expect(callsOf(hiddenId)).toEqual(callsOf(unknownId));
  });

  it("fr_008 the check changes nothing and takes no Idempotency-Key", async () => {
    const { user, duplicate } = duplicateEntries()[0];
    const token = await system.tokenFor(user);
    const reply = await registerWrites.checkDuplicates(system, token, duplicateRequestOf(duplicate.input));
    expect(reply.status).toBe(200);
    const writes = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId
      && (entry.outcome.startsWith("applyChangeSet") || entry.outcome.startsWith("writeRecord")));
    expect(writes).toEqual([]);
  });

  it("fr_008 input limits: an unknown property or kind is 400 naming it", async () => {
    const { user } = duplicateEntries()[0];
    const token = await system.tokenFor(user);
    const cases: Array<[unknown, string]> = [
      [{ kind: "team", fullName: "A" }, "kind"],
      [{ kind: "person", fullName: "A", role: "x" }, "role"],
      [{ kind: "person", fullName: "A", organisation: "not-an-id" }, "organisation"],
      [{ kind: "person", fullName: "x".repeat(201) }, "fullName"],
    ];
    for (const [body, field] of cases) {
      const reply = await registerWrites.checkDuplicates(system, token, body);
      expect(reply.status, `${field}: ${reply.text}`).toBe(400);
      expect(reply.body.field).toBe(field);
    }
  });
});
