// T021 (T-SEAL-03 a and b; CR-F030-07, data-model sections 3 and 6): the body limits of the four limited routes and the seal's own limit.
// One character over a limit is 413 `too_large`, before the seal is read, naming nothing; a seal one over its limit is 400 naming `seal`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CAPS } from "../../services/bff/src/briefings/caps";
import { callWithKey, exportFile, generate, packOf, readableRecordEntries, review, tokenOf } from "../support/briefing-doors";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const entry = () => readableRecordEntries().find((candidate) => candidate.aiOffered && candidate.filterCase === "default" && candidate.subjectKind === "person")!;

/** A JSON body of exactly `length` characters whose only padding is inside one string property. */
function bodyOfLength(fixed: Record<string, unknown>, padded: string, length: number): string {
  const empty = JSON.stringify({ ...fixed, [padded]: "" });
  return JSON.stringify({ ...fixed, [padded]: "x".repeat(length - empty.length) });
}

describe("T-SEAL-03 (b) one character over a body limit is 413 too_large", () => {
  it("on generate, the AI-line action, review and export, with nothing named in the reply", async () => {
    const token = await tokenOf(system, entry().userKey);
    const cases: Array<[string, number]> = [
      ["/api/v1/briefings", CAPS.bodies.generate], ["/api/v1/briefings/ai-line-actions", CAPS.bodies.action],
      ["/api/v1/briefings/reviews", CAPS.bodies.review], ["/api/v1/briefings/exports", CAPS.bodies.export],
    ];
    for (const [path, limit] of cases) {
      const reply = await callBackend(system, token, "POST", path, { rawBody: bodyOfLength({}, "pad", limit + 1), headers: { "idempotency-key": crypto.randomUUID() } });
      expect(reply.status, path).toBe(413);
      expect(reply.body.type, path).toBe("urn:srih:problem:too_large");
      expect(reply.text, path).not.toContain("xxxx");
    }
  }, 120_000);
});

describe("T-SEAL-03 (a) a seal at its limit is read back, and one over it is refused", () => {
  it("a seal of 61,001 characters is 400 naming `seal` on review and on export", async () => {
    const token = await tokenOf(system, entry().userKey);
    const tooLong = "v1.".padEnd(CAPS.seal + 1, "A");
    const reviewed = await review(system, token, tooLong);
    expect([reviewed.status, reviewed.body.field]).toEqual([400, "seal"]);
    const exported = await exportFile(system, token, { seal: tooLong, format: "pdf", confirmedTexts: [] });
    expect([exported.status, JSON.parse(exported.text).field]).toEqual([400, "seal"]);
    const acted = await callWithKey(system, token, "POST", "/api/v1/briefings/ai-line-actions", { seal: tooLong, lineId: "0123456789abcdef", action: "confirm" });
    expect([acted.status, acted.body.field]).toEqual([400, "seal"]);
  }, 120_000);

  it("the largest pack the key holds is sealed inside the limit, and review accepts the seal back", async () => {
    const largest = readableRecordEntries().filter((candidate) => candidate.aiOffered).sort((first, second) => JSON.stringify(second.sections).length - JSON.stringify(first.sections).length)[0];
    const token = await tokenOf(system, largest.userKey);
    const made = packOf(await generate(system, token, largest));
    expect(made.seal.length).toBeLessThanOrEqual(CAPS.seal);
    expect((await review(system, token, made.seal)).status).toBe(200);
  }, 120_000);
});
