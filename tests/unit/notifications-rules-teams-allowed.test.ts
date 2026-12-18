// T006 (FR-010; TS T-RULE-02): `teamsAllowedFor` is the one decision on whether Teams may be told about a record.
import { describe, expect, it } from "vitest";
import { teamsAllowedFor } from "../../packages/notification-rules/teams-allowed";

const RING_FENCED = ["retail-facing"];

describe("T-RULE-02 teamsAllowedFor", () => {
  it("says no for a restricted record", () => {
    expect(teamsAllowedFor({ scope: "network", sensitivity: "restricted" }, RING_FENCED)).toBe("no");
  });

  it("says no for a record in a ring-fenced scope", () => {
    expect(teamsAllowedFor({ scope: "retail-facing", sensitivity: "general" }, RING_FENCED)).toBe("no");
  });

  it("says no when the ring-fenced scopes setting is unreadable (every scope is then ring-fenced)", () => {
    expect(teamsAllowedFor({ scope: "network", sensitivity: "general" }, null)).toBe("no");
  });

  it("says no for a sensitivity it does not know", () => {
    expect(teamsAllowedFor({ scope: "network", sensitivity: "mystery" }, RING_FENCED)).toBe("no");
  });

  it("says yes for a general or sensitive record outside the ring-fenced scopes", () => {
    expect(teamsAllowedFor({ scope: "network", sensitivity: "general" }, RING_FENCED)).toBe("yes");
    expect(teamsAllowedFor({ scope: "network", sensitivity: "sensitive" }, RING_FENCED)).toBe("yes");
  });

  it("says yes when the setting is readable and names no scope", () => {
    expect(teamsAllowedFor({ scope: "retail-facing", sensitivity: "general" }, [])).toBe("yes");
  });
});
