// T021 (T-REV-01 to T-REV-06; FR-011, FR-018, FR-021, FR-034; contracts/briefing-bff.openapi.yaml `markBriefingReviewed`): marking a pack
// reviewed. The service decides; the page's button is only a request. Every answer is read from the started system's reply and its access log.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { canberraDateOf } from "../../packages/commitment-rules";
import { briefingKey } from "../support/briefing-pack";
import { callWithKey, generate, hubUserIdOf, packOf, readableRecordEntries, resetRecordsOnly, review, startRecordsOnlySystem, tokenOf } from "../support/briefing-doors";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startRecordsOnlySystem(); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The name the token carries; the review prints it as the reviewer. */
const nameOfToken = (token: string): string => (JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")) as { name: string }).name;

const offeredEntry = () => readableRecordEntries().find((entry) => entry.aiOffered && entry.filterCase === "default" && entry.subjectKind === "person" && entry.sections.some((section) => section.lines.length > 0))!;

describe("T-REV-01 the service marks a pack reviewed", () => {
  it("answers 200 with status reviewed, the reviewer's name, today's Canberra date, the same lines and a new seal", async () => {
    const entry = offeredEntry();
    const token = await tokenOf(system, entry.userKey);
    const made = packOf(await generate(system, token, entry));
    expect(made.status).toBe("ai-draft");
    expect(made.canMarkReviewed).toBe(true);

    const reply = await review(system, token, made.seal);
    expect(reply.status).toBe(200);
    const reviewed = reply.body as typeof made & { reviewedBy?: string; reviewedOn?: string };
    expect(reviewed.status).toBe("reviewed");
    expect(reviewed.reviewedBy).toBe(nameOfToken(token));
    expect(reviewed.reviewedOn).toBe(canberraDateOf(system.simulationNow));
    expect(reviewed.packId).toBe(made.packId);
    expect(reviewed.seal).not.toBe(made.seal);
    expect(reviewed.sections.map((section) => section.lines.map((line) => line.text))).toEqual(made.sections.map((section) => section.lines.map((line) => line.text)));
    expect(reviewed.canExport).toBe(made.canExport);
    expect(reply.headers["cache-control"]).toMatch(/no-store/);
  }, 120_000);

  it("writes one read entry for the request and nothing else", async () => {
    const entry = offeredEntry();
    const token = await tokenOf(system, entry.userKey);
    const made = packOf(await generate(system, token, entry));
    const before = system.records.accessLogRows().length;
    const reply = await review(system, token, made.seal);
    const rows = system.records.accessLogRows().slice(before).filter((row) => row.srih_requestid === reply.requestId);
    expect(rows.length).toBe(1);
    expect(rows[0].srih_action).toBe("read");
  }, 120_000);
});

describe("T-ACC-01 (review) one read entry names the restricted and ring-fenced records", () => {
  it("names each record the key lists for the pack, in one entry for the request", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.subjectKey === "BRF-PERSON-01" && candidate.userKey === "yumi-se-lead" && candidate.filterCase === "default")!;
    expect(entry.accessLogIds.length, "the key lists records that need an entry").toBeGreaterThan(0);
    const token = await tokenOf(system, entry.userKey);
    const made = packOf(await generate(system, token, entry));
    const reply = await review(system, token, made.seal);
    expect(reply.status).toBe(200);
    const rows = system.records.accessLogRows().filter((row) => row.srih_requestid === reply.requestId && row.srih_action === "read");
    expect(rows.length, "one read entry, not one per row").toBe(1);
    for (const id of entry.accessLogIds) expect(String(rows[0].srih_recordids ?? ""), `entry names ${id}`).toContain(id);
  }, 120_000);
});

describe("T-REV-02 who may review", () => {
  it("the Executive holds no create grant: 403 not_allowed, logged as a refused request, whatever the seal says", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.userKey === "satoshi-executive" && candidate.access === "ok")!;
    const token = await tokenOf(system, entry.userKey);
    const made = packOf(await generate(system, token, entry));
    expect(made.canMarkReviewed).toBe(false);
    const reply = await review(system, token, made.seal);
    expect(reply.status).toBe(403);
    expect(reply.body.type).toBe("urn:srih:problem:not_allowed");
    const refusals = system.records.accessLogRows().filter((row) => row.srih_requestid === reply.requestId && row.srih_outcome === "refused");
    expect(refusals.length).toBe(1);
  }, 120_000);
});

describe("T-REV-02 (b) a user whose access moved after generate", () => {
  it("is not given a line whose source she can no longer open: the line is dropped and lines-dropped-access is said", async () => {
    // The general person is open to a Retail-side user too, so the subject stays hers after the move and only some sources are lost.
    const entry = briefingKey().entries.find((candidate) => candidate.subjectKey === "BRF-GENERAL-01" && candidate.userKey === "yumi-se-lead" && candidate.filterCase === "default")!;
    const token = await tokenOf(system, entry.userKey);
    const made = packOf(await generate(system, token, entry));
    const madeIds = made.sections.flatMap((section) => section.lines.map((line) => line.lineId));
    expect(madeIds.length).toBeGreaterThan(0);
    try {
      // The move lands where F-009's mover lands for the records store: the records mock's access for the user.
      system.records.changeUserAccess(hubUserIdOf(entry.userKey), { scopes: ["retail-facing"], clearance: "general" });
      const reply = await review(system, token, made.seal);
      expect(reply.status, "the subject is still hers to open, so the review is answered").toBe(200);
      const reviewed = reply.body as typeof made;
      const keptIds = reviewed.sections.flatMap((section) => section.lines.map((line) => line.lineId));
      expect(keptIds.length, "some line is dropped").toBeLessThan(madeIds.length);
      for (const lineId of keptIds) expect(madeIds, "a line she was never shown is never added").toContain(lineId);
      expect(reviewed.notices).toContain("lines-dropped-access");
      // What is left is at most what the key says a Retail-side user at the General level is given: a line the seal held whose wording would now differ is dropped too.
      const asha = briefingKey().entries.find((candidate) => candidate.subjectKey === entry.subjectKey && candidate.userKey === "asha-retail-engager" && candidate.filterCase === "default")!;
      expect(keptIds.length).toBeLessThanOrEqual(asha.sections.reduce((total, section) => total + section.lines.length, 0));
    } finally {
      await resetRecordsOnly(system);
    }
  }, 120_000);
});

describe("T-REV-03 the seal is checked", () => {
  it("a seal made for another user is 403 seal_not_yours", async () => {
    const entry = offeredEntry();
    const made = packOf(await generate(system, await tokenOf(system, entry.userKey), entry));
    const other = readableRecordEntries().find((candidate) => candidate.aiOffered && candidate.userKey !== entry.userKey)!;
    const reply = await review(system, await tokenOf(system, other.userKey), made.seal);
    expect(reply.status).toBe(403);
    expect(reply.body.type).toBe("urn:srih:problem:seal_not_yours");
  }, 120_000);

  it("a seal with one character changed is 409 seal_not_valid, and so is a made-up one", async () => {
    const entry = offeredEntry();
    const token = await tokenOf(system, entry.userKey);
    const made = packOf(await generate(system, token, entry));
    const last = made.seal.slice(-1) === "A" ? "B" : "A";
    for (const seal of [`${made.seal.slice(0, -1)}${last}`, "v1.AAAA.AAAA", "not a seal"]) {
      const reply = await review(system, token, seal);
      expect(reply.status, seal.slice(0, 12)).toBe(409);
      expect(reply.body.type).toBe("urn:srih:problem:seal_not_valid");
    }
  }, 120_000);
});

describe("T-REV-04 the request is checked first", () => {
  it("an extra property, a missing seal and a body that is not an object are 400, naming the field", async () => {
    const token = await tokenOf(system, offeredEntry().userKey);
    for (const [body, field] of [[{ seal: "x", extra: 1 }, "extra"], [{}, "seal"], [[], "body"]] as const) {
      const reply = await callWithKey(system, token, "POST", "/api/v1/briefings/reviews", body);
      expect(reply.status).toBe(400);
      expect(reply.body.field).toBe(field);
    }
  });

  it("a body over 70,000 characters is 413 too_large before the seal is read", async () => {
    const token = await tokenOf(system, offeredEntry().userKey);
    const reply = await review(system, token, "x".repeat(70_001));
    expect(reply.status).toBe(413);
    expect(reply.body.type).toBe("urn:srih:problem:too_large");
  });
});

describe("T-REV-05 a pack needs a source", () => {
  it("a pack with no line has nothing to review, and its flag says so", async () => {
    const empty = briefingKey().entries.find((candidate) => candidate.access === "ok" && candidate.sections.every((section) => section.lines.length === 0));
    expect(empty, "the key holds a readable pack with no line").toBeDefined();
    const token = await tokenOf(system, empty!.userKey);
    const made = packOf(await generate(system, token, empty!));
    expect(made.canMarkReviewed).toBe(false);
    const reply = await review(system, token, made.seal);
    expect(reply.status).toBe(409);
    expect(reply.body.type).toBe("urn:srih:problem:not_ready");
  }, 120_000);
});
