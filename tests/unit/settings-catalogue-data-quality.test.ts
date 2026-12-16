// F-031 T016 (TS-34 part; FR-004, FR-007, FR-012, FR-014, FR-021; CR-F031-07, approved at G4 on 16 Dec 2026): the settings
// F-031 adds to F-034's catalogue. Four lists of field codes, one per record type, and the default channel of the weekly
// digest. A list takes only the codes allowed for its type, each once, and is never empty; the channel is teams or email.
// The settings F-034 already holds for F-031 still validate.
import { describe, expect, it } from "vitest";
import { checkedSettingValue, definitionOf, readStoredSetting } from "../../packages/settings-catalogue";

const COMPLETENESS = {
  person: { key: "dataQuality.completeness.person", seeded: ["organisation", "positionTitle", "workEmail", "steward", "nextReviewDate"], otherType: "organisationType" },
  organisation: { key: "dataQuality.completeness.organisation", seeded: ["organisationType", "steward", "nextReviewDate"], otherType: "workEmail" },
  issue: { key: "dataQuality.completeness.issue", seeded: ["responsiblePerson", "steward"], otherType: "nextReviewDate" },
  position: { key: "dataQuality.completeness.position", seeded: ["responsiblePerson", "steward", "nextReviewDate"], otherType: "category" },
} as const;

const definition = (key: string) => {
  const found = definitionOf(key);
  if (!found) throw new Error(`no definition for ${key}`);
  return found;
};

describe.each(Object.entries(COMPLETENESS))("TS-34 %s completeness list", (_type, { key, seeded, otherType }) => {
  it("fr_012 is defined as a list owned by F-031, seeded as the data model says, and changeable here", () => {
    expect(definition(key)).toMatchObject({ kind: "list", ownedBy: "F-031", change: "here", fsDefault: seeded });
  });

  it("fr_012 accepts its seeded value and stores it as JSON text", () => {
    const checked = checkedSettingValue(definition(key), [...seeded]);
    expect(checked).toMatchObject({ ok: true, text: JSON.stringify(seeded) });
  });

  it("fr_012 reads the stored text back", () => {
    expect(readStoredSetting(definition(key), JSON.stringify(seeded))).toEqual({ ok: true, value: seeded });
  });

  it("fr_012 refuses an unknown field code", () => {
    expect(checkedSettingValue(definition(key), [...seeded, "notAField"]).ok).toBe(false);
  });

  it("fr_012 refuses a field code allowed for another type", () => {
    expect(checkedSettingValue(definition(key), [seeded[0], otherType]).ok).toBe(false);
  });

  it("fr_012 refuses an empty list and a code given twice", () => {
    expect(checkedSettingValue(definition(key), []).ok).toBe(false);
    expect(checkedSettingValue(definition(key), [seeded[0], seeded[0]]).ok).toBe(false);
  });

  it("fr_012 refuses a value that is not a list of text", () => {
    expect(checkedSettingValue(definition(key), "steward").ok).toBe(false);
    expect(checkedSettingValue(definition(key), [1, 2]).ok).toBe(false);
  });
});

describe("TS-34 the person list takes up to eight codes (CR-F031-07: maxItems up to 8)", () => {
  it("fr_012 accepts every code allowed for a person and refuses a ninth", () => {
    const all = ["organisation", "positionTitle", "branch", "workEmail", "workPhone", "steward", "nextReviewDate", "responsiblePerson"];
    expect(checkedSettingValue(definition(COMPLETENESS.person.key), all).ok).toBe(true);
    expect(checkedSettingValue(definition(COMPLETENESS.person.key), [...all, "status"]).ok).toBe(false);
  });
});

describe("TS-34 the default channel of the weekly digest", () => {
  const channel = () => definition("notification.digest.defaultChannel");

  it("fr_021 is a channel setting seeded as teams, allowing teams and email only", () => {
    expect(channel()).toMatchObject({ kind: "channel", fsDefault: "teams", ownedBy: "F-031", change: "here", limits: { allowed: ["teams", "email"] } });
  });

  it.each(["teams", "email"])("fr_021 accepts %s", (value) => {
    expect(checkedSettingValue(channel(), value).ok).toBe(true);
  });

  it.each(["sms", "teams-and-email", "none", "", 3])("fr_021 refuses %s", (value) => {
    expect(checkedSettingValue(channel(), value).ok).toBe(false);
  });
});

describe("TS-34 the settings F-034 already holds for F-031 still validate", () => {
  it("fr_004 the review months, the stale days and the digest day and time", () => {
    expect(checkedSettingValue(definition("review.months.personAndOrganisation"), 6).ok).toBe(true);
    expect(checkedSettingValue(definition("review.months.position"), 3).ok).toBe(true);
    expect(checkedSettingValue(definition("stale.days"), 60).ok).toBe(true);
    expect(checkedSettingValue(definition("notification.digest.dayAndTime"), { day: "monday", time: "07:00" }).ok).toBe(true);
    expect(checkedSettingValue(definition("notification.digest.dayAndTime"), { day: "someday", time: "07:00" }).ok).toBe(false);
  });
});
