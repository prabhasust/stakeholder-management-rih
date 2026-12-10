// F-025 T018 (TS-09, TS-10 unit part; FR-001, FR-002, FR-003, FR-006, SC-001): the rules for a new assessment, before any
// store call. Each refusal names the reason of data-model.md section 5 and the field at fault. The column-profile check
// refuses a caller whose hidden fields for `assessment` are not empty. The record id is a UUID v5 of the stakeholder,
// the caller and the Idempotency-Key, so a repeat of one request is the same record.
import { describe, expect, it } from "vitest";
import type { UserAccess } from "../../packages/access-model";
import { assessmentIdOf, checkedAssessmentInput, holdsAssessmentProfile } from "../../services/bff/src/relationships/assessment-rules";

const valid = { relationshipStatus: "steady", sentiment: "neutral", power: 3, proximity: 2, interest: 4, urgency: 1, comment: "Met twice this quarter." };
const UUID_V5 = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const refusal = (body: unknown) => {
  const checked = checkedAssessmentInput(body);
  return checked.ok ? "accepted" : { reason: checked.reason, field: checked.field };
};

describe("TS-09 the fields a relationship owner types", () => {
  it("fr_002 accepts a full assessment and returns exactly what was typed", () => {
    expect(checkedAssessmentInput(valid)).toEqual({ ok: true, value: valid });
  });

  it("fr_002 an empty sentiment and an empty comment pass, as null", () => {
    const withoutOptional = { relationshipStatus: "at-risk", power: 5, proximity: 5, interest: 5, urgency: 5 };
    expect(checkedAssessmentInput(withoutOptional)).toEqual({ ok: true, value: { ...withoutOptional, sentiment: null, comment: null } });
    expect(checkedAssessmentInput({ ...valid, sentiment: null, comment: "" }).ok).toBe(true);
  });

  it.each(["power", "proximity", "interest", "urgency"])("fr_002 a %s of 0 or 6 is out_of_range and names it", (field) => {
    expect(refusal({ ...valid, [field]: 0 })).toEqual({ reason: "out_of_range", field });
    expect(refusal({ ...valid, [field]: 6 })).toEqual({ reason: "out_of_range", field });
  });

  it.each(["power", "interest"])("fr_002 a %s that is a fraction or a text is out_of_range", (field) => {
    expect(refusal({ ...valid, [field]: 2.5 })).toEqual({ reason: "out_of_range", field });
    expect(refusal({ ...valid, [field]: "3" })).toEqual({ reason: "out_of_range", field });
  });

  it("fr_002 an unknown relationship status or sentiment is not_on_scale", () => {
    expect(refusal({ ...valid, relationshipStatus: "lost" })).toEqual({ reason: "not_on_scale", field: "relationshipStatus" });
    expect(refusal({ ...valid, relationshipStatus: "not-assessed" })).toEqual({ reason: "not_on_scale", field: "relationshipStatus" });
    expect(refusal({ ...valid, sentiment: "ecstatic" })).toEqual({ reason: "not_on_scale", field: "sentiment" });
  });

  it.each(["relationshipStatus", "power", "proximity", "interest", "urgency"])("fr_002 a missing %s is required and names it", (field) => {
    const { [field]: _left, ...without } = valid as Record<string, unknown>;
    expect(refusal(without)).toEqual({ reason: "required", field });
    expect(refusal({ ...valid, [field]: null })).toEqual({ reason: "required", field });
  });

  it("fr_002 a comment of 4,000 characters passes and one of 4,001 is too_long", () => {
    expect(checkedAssessmentInput({ ...valid, comment: "a".repeat(4000) }).ok).toBe(true);
    expect(refusal({ ...valid, comment: "a".repeat(4001) })).toEqual({ reason: "too_long", field: "comment" });
  });

  it("fr_002 a body that is not an object is refused as a missing status", () => {
    expect(refusal(null)).toEqual({ reason: "required", field: "relationshipStatus" });
    expect(refusal([valid])).toEqual({ reason: "required", field: "relationshipStatus" });
  });
});

describe("TS-09 fields the hub sets are never taken from the caller", () => {
  it.each(["assessedBy", "assessedOn", "priorityScore", "scope", "sensitivity", "stakeholder"])("fr_003 a body naming %s is not_settable", (field) => {
    expect(refusal({ ...valid, [field]: "anything" })).toEqual({ reason: "not_settable", field });
  });

  it("fr_003 any other unknown property is refused too, naming it", () => {
    expect(refusal({ ...valid, favourite: true })).toEqual({ reason: "not_settable", field: "favourite" });
  });

  it("fr_003 a not-settable field is refused before a bad value in a typed one", () => {
    expect(refusal({ ...valid, power: 9, assessedBy: "x" })).toEqual({ reason: "not_settable", field: "assessedBy" });
  });
});

describe("TS-09 the column profile", () => {
  const user = (hiddenFields: string[]): UserAccess => ({
    hubUserId: "00000000-0000-4000-8000-00000000a601", roles: ["relationship_owner"], scopes: ["network"], clearance: { network: "restricted" },
    holdsColumnProfile: hiddenFields.length === 0, hubWideClearance: "restricted", hiddenFields,
  });

  it("fr_001 a holder (no hidden assessment field) passes", () => {
    expect(holdsAssessmentProfile(user([]))).toBe(true);
  });

  it("fr_001 a caller with any hidden assessment field is refused", () => {
    expect(holdsAssessmentProfile(user(["assessment.comment"]))).toBe(false);
    expect(holdsAssessmentProfile(user(["assessment.statusRating", "assessment.power"]))).toBe(false);
  });

  it("fr_001 hidden fields of another table do not count", () => {
    expect(holdsAssessmentProfile(user(["interaction.notes"]))).toBe(true);
  });
});

describe("TS-10 the assessment id", () => {
  const STAKEHOLDER = "11111111-1111-4111-8111-111111111111";
  const CALLER = "22222222-2222-4222-8222-222222222222";
  const KEY = "33333333-3333-4333-8333-333333333333";

  it("fr_006 is a UUID v5, and the same for the same stakeholder, caller and key", () => {
    const id = assessmentIdOf(STAKEHOLDER, CALLER, KEY);
    expect(id).toMatch(UUID_V5);
    expect(assessmentIdOf(STAKEHOLDER, CALLER, KEY)).toBe(id);
  });

  it("fr_006 differs when the key, the caller or the stakeholder differs", () => {
    const id = assessmentIdOf(STAKEHOLDER, CALLER, KEY);
    expect(assessmentIdOf(STAKEHOLDER, CALLER, "44444444-4444-4444-8444-444444444444")).not.toBe(id);
    expect(assessmentIdOf(STAKEHOLDER, "55555555-5555-4555-8555-555555555555", KEY)).not.toBe(id);
    expect(assessmentIdOf("66666666-6666-4666-8666-666666666666", CALLER, KEY)).not.toBe(id);
  });

  it("fr_006 does not confuse the three parts: swapping caller and stakeholder gives another id", () => {
    expect(assessmentIdOf(CALLER, STAKEHOLDER, KEY)).not.toBe(assessmentIdOf(STAKEHOLDER, CALLER, KEY));
  });

  it("fr_006 ignores the case of the key, as the kept-reply rule does", () => {
    expect(assessmentIdOf(STAKEHOLDER, CALLER, KEY.toUpperCase())).toBe(assessmentIdOf(STAKEHOLDER, CALLER, KEY));
  });
});
