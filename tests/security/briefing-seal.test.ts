// T007 (T-SEAL-01, T-SEAL-04; FR-018, FR-019, NFR-SEC-A10, NFR-ARC-01; ADR-F030-01): a seal that has been changed, signed with
// another key, left too long, made for another user or written by another version is refused, the refusal is logged without any
// of the seal's content, and a restarted process refuses every earlier seal. Written before T008: fails until `seal.ts` exists.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createSealer, SealRefused } from "../../services/bff/src/briefings/seal";
import { NOW, OID, payloadOf, uuidFor, WORST_CASE } from "../support/briefing-seal-fixtures";

const SMALL = { ...WORST_CASE, lines: 6, records: 10 };

function refusalOf(open: () => unknown): { reason: string; status: number } {
  try { open(); } catch (error) {
    if (error instanceof SealRefused) return { reason: error.reason, status: error.status };
    throw error;
  }
  throw new Error("the seal was accepted");
}

describe("T-SEAL-01 a seal that is not good is refused, and the refusal is logged", () => {
  const logged: Array<{ reason: string }> = [];
  const sealer = createSealer({ now: () => NOW, onRefused: (event) => logged.push(event) });
  const good = sealer.sign(payloadOf(SMALL));
  const [version, payload, signature] = good.split(".");

  it("accepts the good seal for its own caller", () => {
    expect(sealer.open(good, OID).packId).toBe(payloadOf(SMALL).packId);
  });

  it("refuses a changed payload: 409 seal_not_valid", () => {
    const changed = Buffer.from(payload, "base64url").toString("utf8").replace('"reviewed"', '"ai-draft"');
    expect(refusalOf(() => sealer.open(`${version}.${Buffer.from(changed).toString("base64url")}.${signature}`, OID))).toEqual({ reason: "seal_not_valid", status: 409 });
  });

  it("refuses a wrong signature, and a signature of the wrong length: 409 seal_not_valid", () => {
    const flipped = `${signature.slice(0, -1)}${signature.endsWith("A") ? "B" : "A"}`;
    expect(refusalOf(() => sealer.open(`${version}.${payload}.${flipped}`, OID)).reason).toBe("seal_not_valid");
    expect(refusalOf(() => sealer.open(`${version}.${payload}.${signature.slice(0, 10)}`, OID)).reason).toBe("seal_not_valid");
  });

  it("refuses text that is not a seal at all: 409 seal_not_valid, never an error", () => {
    for (const text of ["", "v1", "v1..", "v1.a.b.c", "not a seal", "v1.%%%.%%%"]) {
      expect(refusalOf(() => sealer.open(text, OID)), text).toEqual({ reason: "seal_not_valid", status: 409 });
    }
  });

  it("refuses an unknown version, even when it is signed by this process: 409 seal_not_valid", () => {
    // A seal of version 2 that this process signed correctly is still refused: the version is checked, not only the signature.
    const second = createSealer({ now: () => NOW, version: "v2" }).sign(payloadOf(SMALL));
    expect(second.startsWith("v2.")).toBe(true);
    expect(refusalOf(() => sealer.open(second, OID)).reason).toBe("seal_not_valid");
    expect(refusalOf(() => sealer.open(`v2.${payload}.${signature}`, OID)).reason).toBe("seal_not_valid");
  });

  it("refuses a seal after its 8 hours: 409 seal_not_valid, and not a moment before", () => {
    const eightHours = 8 * 60 * 60 * 1000;
    const justBefore = createSealer({ key: Buffer.alloc(32, 1), now: () => new Date(NOW.getTime() + eightHours - 1) });
    const justAfter = createSealer({ key: Buffer.alloc(32, 1), now: () => new Date(NOW.getTime() + eightHours + 1) });
    const signed = createSealer({ key: Buffer.alloc(32, 1), now: () => NOW }).sign(payloadOf(SMALL));
    expect(justBefore.open(signed, OID).packId).toBeDefined();
    expect(refusalOf(() => justAfter.open(signed, OID))).toEqual({ reason: "seal_not_valid", status: 409 });
  });

  it("refuses another user's seal: 403 seal_not_yours", () => {
    expect(refusalOf(() => sealer.open(good, uuidFor("another user")))).toEqual({ reason: "seal_not_yours", status: 403 });
  });

  it("logs each refusal with its reason, and the log line holds nothing of the seal", () => {
    expect(logged.length).toBeGreaterThanOrEqual(8);
    expect(new Set(logged.map((event) => event.reason))).toEqual(new Set(["seal_not_valid", "seal_not_yours"]));
    const everything = JSON.stringify(logged);
    for (const part of [payload, signature, OID, payloadOf(SMALL).packId]) expect(everything).not.toContain(part);
  });

  it("does not put the seal in the message of a refusal", () => {
    try { sealer.open(`${version}.${payload}.${signature.slice(0, 10)}`, OID); } catch (error) {
      expect((error as Error).message).not.toContain(payload);
    }
  });
});

describe("T-SEAL-04 a restart refuses an old seal", () => {
  it("a new process key does not open a seal that the old key signed", () => {
    const before = createSealer({ now: () => NOW });
    const after = createSealer({ now: () => NOW });
    const seal = before.sign(payloadOf(SMALL));
    expect(before.open(seal, OID).packId).toBeDefined();
    expect(refusalOf(() => after.open(seal, OID))).toEqual({ reason: "seal_not_valid", status: 409 });
  });
});

describe("how the seal is built (regression guard for ADR-F030-01)", () => {
  const source = readFileSync("services/bff/src/briefings/seal.ts", "utf8");

  it("compares signatures in constant time and uses only node:crypto", () => {
    expect(source).toContain("timingSafeEqual");
    expect(source).toContain('from "node:crypto"');
    const imports = [...source.matchAll(/^import .* from "([^"]+)"/gm)].map((match) => match[1]);
    expect(imports.filter((name) => !name.startsWith("node:") && !name.startsWith("."))).toEqual([]);
  });

  it("never writes the process key to a file or a log", () => {
    expect(source).not.toMatch(/writeFile|appendFile|console\.|process\.env/);
  });
});
