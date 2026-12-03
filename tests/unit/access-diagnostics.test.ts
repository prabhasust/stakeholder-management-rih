// T014 (FR-017, NFR-SEC-L01, BE-20): the access diagnostics are one line each with the request id and a category,
// and never a field value, a record id list or a token.
import { describe, expect, it } from "vitest";
import {
  ACCESS_DIAGNOSTIC_CATEGORIES, accessDiagnosticLine, createAccessDiagnostics, type AccessDiagnosticCategory,
} from "../../services/bff/src/logging/access-diagnostics";

const SEEDED_FIELD_VALUE = "Synthetic briefing about the western network upgrade";
const RECORD_IDS = "00000000-0000-4000-8000-0000000000a1\n00000000-0000-4000-8000-0000000000a2";
const TOKEN = "test-only-MOCK-TOKEN-0123456789abcdef";

describe("the five access diagnostics (NFR-SEC-L01)", () => {
  it("nfr_sec_l01 the categories are exactly the five the plan names", () => {
    expect([...ACCESS_DIAGNOSTIC_CATEGORIES]).toEqual(["access.mismatch", "log_unavailable", "queue_full", "event_send_failed", "settings_unusable"]);
  });

  it.each(["access.mismatch", "log_unavailable", "queue_full", "event_send_failed", "settings_unusable"] as const)(
    "nfr_sec_l01 %s writes one line holding only the category and the request id",
    (category) => {
      const lines: string[] = [];
      createAccessDiagnostics((line) => lines.push(line)).record(category, "r1");
      expect(lines).toHaveLength(1);
      expect(JSON.parse(lines[0])).toEqual({ diagnostic: category, requestId: "r1" });
    },
  );
});

describe("nothing else reaches the line (BE-20)", () => {
  it("nfr_sec_l01 a field value, a record id list or a token passed in never appears", () => {
    const lines: string[] = [];
    const record = createAccessDiagnostics((line) => lines.push(line)).record as (...anything: unknown[]) => void;
    record("log_unavailable", "r1", SEEDED_FIELD_VALUE, RECORD_IDS, { token: TOKEN });
    expect(lines.join("\n")).not.toContain("Synthetic briefing");
    expect(lines.join("\n")).not.toContain("0000000000a1");
    expect(lines.join("\n")).not.toContain(TOKEN);
  });

  it("nfr_sec_l01 a request id that is not a plain identifier is written as invalid", () => {
    expect(JSON.parse(accessDiagnosticLine("queue_full", SEEDED_FIELD_VALUE))).toEqual({ diagnostic: "queue_full", requestId: "invalid" });
  });

  it("nfr_sec_l01 an unknown category is refused, so no free text becomes a category", () => {
    expect(() => accessDiagnosticLine(SEEDED_FIELD_VALUE as AccessDiagnosticCategory, "r1")).toThrow();
  });
});
