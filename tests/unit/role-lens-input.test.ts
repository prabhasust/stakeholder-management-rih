// TS-02: what the lens door accepts (F-015 FR-001, FR-002, I-LENS-4). Synthetic role ids only.
import { describe, expect, it } from "vitest";
import { readLensInput } from "../../services/bff/src/role-lens/lens-input";

const CLIENT_ROLE = "00000000-0000-4000-8000-0000000000c1";
const STAKEHOLDER_ROLE = "00000000-0000-4000-8000-0000000000a1";
const ROLES = [
  { id: CLIENT_ROLE, side: "client" as const },
  { id: STAKEHOLDER_ROLE, side: "stakeholder" as const },
];

describe("readLensInput", () => {
  it("reads no role as All contexts", () => {
    expect(readLensInput({}, ROLES)).toEqual({ ok: true, lens: { internalRole: null, externalRole: null } });
  });

  it("reads one role of each side", () => {
    const query = { internalRole: CLIENT_ROLE, externalRole: STAKEHOLDER_ROLE };
    expect(readLensInput(query, ROLES)).toEqual({ ok: true, lens: { internalRole: CLIENT_ROLE, externalRole: STAKEHOLDER_ROLE } });
  });

  it("refuses a role of the wrong side, naming the parameter", () => {
    expect(readLensInput({ internalRole: STAKEHOLDER_ROLE }, ROLES)).toEqual({ ok: false, reason: "role_side_mismatch", field: "internalRole" });
    expect(readLensInput({ externalRole: CLIENT_ROLE }, ROLES)).toEqual({ ok: false, reason: "role_side_mismatch", field: "externalRole" });
  });

  it("refuses an id that is no role", () => {
    const stranger = "00000000-0000-4000-8000-0000000000ff";
    expect(readLensInput({ externalRole: stranger }, ROLES)).toEqual({ ok: false, reason: "not_on_list", field: "externalRole" });
  });

  it("refuses a parameter it does not know, and accepts one the door lists", () => {
    expect(readLensInput({ colour: "red" }, ROLES)).toEqual({ ok: false, reason: "unknown_parameter", field: "colour" });
    expect(readLensInput({ limit: "10" }, ROLES, { otherParameters: ["limit"] }).ok).toBe(true);
  });

  it("on a door that needs a role, refuses neither chosen, naming internalRole", () => {
    expect(readLensInput({}, ROLES, { requireOne: true })).toEqual({ ok: false, reason: "role_required", field: "internalRole" });
    expect(readLensInput({ externalRole: STAKEHOLDER_ROLE }, ROLES, { requireOne: true }).ok).toBe(true);
  });
});
