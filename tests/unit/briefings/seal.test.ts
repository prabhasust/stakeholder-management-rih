// T007 (T-SEAL-02, T-SEAL-03 unit part, T-SEAL-05 unit part; FR-018, FR-019, BRU-003, FS-BRF-05, NFR-ARC-01; data-model sections 3
// and 6; ADR-F030-01). What the seal holds, how long it can get, and what an AI-line action may name. Written before T008: it fails
// until `services/bff/src/briefings/seal.ts` and `caps.ts` exist.
import { describe, expect, it } from "vitest";
import { CAPS, SECTION_IDS } from "../../../services/bff/src/briefings/caps";
import { createSealer, digestOf, requireAiLine, sealPack, type PackToSeal, type SectionId } from "../../../services/bff/src/briefings/seal";
import { NOW, OID, payloadOf, uuidFor, WORST_CASE, type FixtureShape } from "../../support/briefing-seal-fixtures";

const sealer = () => createSealer({ now: () => NOW });

/** A pack to seal: the lines of a payload, shared over the eight sections by their caps. */
function packOf(shape: FixtureShape): PackToSeal {
  const { lines, ...rest } = payloadOf(shape);
  let taken = 0;
  const sections = SECTION_IDS.map((id) => {
    const share = lines.slice(taken, taken + CAPS.sectionLines[id]);
    taken += share.length;
    return { id, lines: share };
  });
  return { payload: rest, sections };
}

/** Characters that JSON writes as an escape: a quote and a backslash in the event id, non-ASCII letters in the reviewer name. */
const ESCAPED: FixtureShape = { ...WORST_CASE, eventId: '"\\'.repeat(256), reviewerName: "é".repeat(200) };

describe("the one table of caps (data-model section 3)", () => {
  it("holds the pack caps, the read caps and the body limits as written", () => {
    expect(CAPS.packLines).toBe(160);
    expect(CAPS.citationsPerLine).toBe(10);
    expect(CAPS.drawnOn).toBe(350);
    expect(CAPS.aiLines).toBe(8);
    expect(CAPS.seal).toBe(61000);
    expect(CAPS.bodies).toEqual({ generate: 4000, action: 70000, review: 70000, export: 100000 });
    expect(CAPS.read).toMatchObject({ linksPerPerson: 500, interactions: 400, recordsPerKind: 200, invitees: 50, meetings: 50, roleIds: 20, candidateSources: 400 });
  });

  it("gives the eight sections 6, 20, 15, 15, 15, 20, 45 and 24 lines, which add up to the pack's 160", () => {
    expect(SECTION_IDS.map((id) => CAPS.sectionLines[id])).toEqual([6, 20, 15, 15, 15, 20, 45, 24]);
    expect(SECTION_IDS.reduce((sum, id) => sum + CAPS.sectionLines[id], 0)).toBe(CAPS.packLines);
  });
});

describe("what the seal holds (T-SEAL-02)", () => {
  it("is ids, indexes and digests only: a planted text, title or name on a line or on the pack is not in the signed payload", () => {
    const planted = "PLANTED-MARKER-0001";
    const payload = payloadOf({ ...WORST_CASE, lines: 3, records: 5 });
    const withExtras = { ...payload, title: planted, lines: payload.lines.map((line) => ({ ...line, text: planted, title: planted })) };
    const signer = sealer();
    const seal = signer.sign(withExtras as never);
    const decoded = Buffer.from(seal.split(".")[1], "base64url").toString("utf8");
    expect(decoded).not.toContain(planted);
    expect(JSON.parse(decoded).lines[0]).toEqual({ lineId: payload.lines[0].lineId, kind: "from-records", state: "ai-confirmed", digest: payload.lines[0].digest, sources: payload.lines[0].sources });
  });

  it("digests a line's wording as the first 32 hex characters of its SHA-256", () => {
    expect(digestOf("A line.")).toMatch(/^[0-9a-f]{32}$/);
    expect(digestOf("A line.")).toBe(digestOf("A line."));
    expect(digestOf("A line.")).not.toBe(digestOf("A line,"));
  });

  it("opens to the payload that was signed, for the caller it was made for", () => {
    const payload = payloadOf({ ...WORST_CASE, lines: 12, records: 30 });
    const signer = sealer();
    expect(signer.open(signer.sign(payload), OID)).toEqual(payload);
  });
});

describe("how long the seal can be (T-SEAL-03, unit part)", () => {
  it("signs the worst case at every cap at once to at most 60,807 characters", () => {
    const seal = sealer().sign(payloadOf(WORST_CASE));
    expect(seal.length).toBeLessThanOrEqual(60_807);
    expect(seal.length, "the worst case should be close to its estimate, or the fixture is not the worst case").toBeGreaterThan(60_000);
    expect(seal).toMatch(/^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  });

  it("a fixture whose event id and reviewer name are escaped characters makes the first signed seal longer than 61,000", () => {
    expect(sealer().sign(payloadOf(ESCAPED)).length).toBeGreaterThan(CAPS.seal);
  });

  it("sealPack then cuts the last lines, says how many in notShown, and never returns a seal over 61,000", () => {
    const sealed = sealPack(sealer(), packOf(ESCAPED));
    if (sealed.kind !== "sealed") throw new Error("expected a sealed pack");
    expect(sealed.seal.length).toBeLessThanOrEqual(CAPS.seal);
    const cut = Object.values(sealed.notShown).reduce((sum, count) => sum + count, 0);
    expect(cut).toBeGreaterThan(0);
    expect(sealed.payload.lines).toHaveLength(WORST_CASE.lines - cut);
    // Nothing is cut that is not said: the sections' notShown add up to the lines left out.
    expect(Object.keys(sealed.notShown).sort()).toEqual([...SECTION_IDS].sort());
  });

  it("sealPack seals a pack that fits, and cuts nothing", () => {
    const sealed = sealPack(sealer(), packOf(WORST_CASE));
    if (sealed.kind !== "sealed") throw new Error("expected a sealed pack");
    expect(Object.values(sealed.notShown).every((count) => count === 0)).toBe(true);
    expect(sealed.payload.lines).toHaveLength(WORST_CASE.lines);
  });

  it("sealPack gives unavailable, and no seal, when nothing is left to cut", () => {
    const sealed = sealPack(sealer(), packOf(WORST_CASE), { limit: 1000 });
    expect(sealed).toEqual({ kind: "unavailable" });
  });
});

describe("the line an AI-line action names (T-SEAL-05, unit part)", () => {
  const payload = payloadOf({ ...WORST_CASE, lines: 4, records: 8 });
  payload.lines[0] = { ...payload.lines[0], kind: "ai", state: "ai-draft" };
  const refusal = (lineId: string): unknown => {
    try { requireAiLine(payload, lineId); } catch (error) { return { field: (error as { field?: string }).field, name: (error as Error).name, message: (error as Error).message }; }
    return "no refusal";
  };

  it("finds an AI line that is in the seal", () => {
    expect(requireAiLine(payload, payload.lines[0].lineId).lineId).toBe(payload.lines[0].lineId);
  });

  it("refuses a lineId that is not in the seal, a From records line and a removed line with one identical bad_request on field lineId", () => {
    const notInSeal = refusal("0123456789abcdef");
    const fromRecords = refusal(payload.lines[1].lineId);
    const removed = refusal(uuidFor("a removed line").slice(0, 16).replace(/-/g, "0"));
    expect(notInSeal).toEqual({ field: "lineId", name: "BriefingBadRequest", message: expect.any(String) });
    expect(fromRecords).toEqual(notInSeal);
    expect(removed).toEqual(notInSeal);
  });
});
