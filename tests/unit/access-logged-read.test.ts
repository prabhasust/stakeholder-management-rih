// T079 (T-LOG-02 unit part; AM-11, R-04; FR-016, NFR-PRV-04, NFR-SEC-L03): which replies are logged. One entry per
// request when the reply holds a restricted record, a record in a ring-fenced scope (a composite one when either of
// its scopes is ring-fenced, CHK013), or an opened opinion field (names only). Hub-wide is never ring-fenced.
import { describe, expect, it } from "vitest";
import { loggedReadOf, type AccessSettings, type RecordFacts, type UserAccess } from "../../packages/access-model";
import { validSettingRows } from "../support/access-settings-fixtures";

const user: UserAccess = {
  hubUserId: "00000000-0000-4000-8000-00000000d001", roles: ["engager"], scopes: ["network", "retail-facing"],
  clearance: { network: "restricted", "retail-facing": "restricted" }, holdsColumnProfile: true,
  hubWideClearance: "restricted", hiddenFields: [],
};
/** retail-facing is the ring-fenced scope in the fixture. */
const settings = validSettingRows() as unknown as AccessSettings;

const ID = {
  plain: "00000000-0000-4000-8000-000000001001",
  restricted: "00000000-0000-4000-8000-000000001002",
  fenced: "00000000-0000-4000-8000-000000001003",
  composite: "00000000-0000-4000-8000-000000001004",
  opinion: "00000000-0000-4000-8000-000000001005",
  hubWide: "00000000-0000-4000-8000-000000001006",
};

function row(id: string, facts: Partial<RecordFacts>, openedOpinionFields: string[] = []) {
  return {
    id, openedOpinionFields,
    facts: { table: "srih_interaction", kindClass: "business", scope: "network", sensitivity: "general", hasParent: false, isLink: false, ...facts } as RecordFacts,
  };
}

describe("T-LOG-02 which replies are logged (AM-11)", () => {
  it("fr_016 a general record in a scope not ring-fenced, with no opinion field, is not logged", () => {
    expect(loggedReadOf(user, [row(ID.plain, {})], settings)).toMatchObject({ logged: false, recordIds: [], count: 0, fieldNames: [] });
  });

  it("fr_016 a restricted record is logged with receipt sensitivity", () => {
    expect(loggedReadOf(user, [row(ID.plain, {}), row(ID.restricted, { sensitivity: "restricted" })], settings))
      .toEqual({ logged: true, recordIds: [ID.restricted], count: 1, fieldNames: [], receipt: "sensitivity" });
  });

  it("fr_016 a record in a ring-fenced scope is logged with receipt scope", () => {
    expect(loggedReadOf(user, [row(ID.fenced, { scope: "retail-facing" })], settings))
      .toEqual({ logged: true, recordIds: [ID.fenced], count: 1, fieldNames: [], receipt: "scope" });
  });

  it("fr_016 a composite record with one ring-fenced scope is logged (CHK013)", () => {
    expect(loggedReadOf(user, [row(ID.composite, { scope: "network-and-retail-facing" })], settings))
      .toMatchObject({ logged: true, recordIds: [ID.composite], receipt: "scope" });
  });

  it("fr_016 an opened opinion field is logged with receipt field and its name only", () => {
    expect(loggedReadOf(user, [row(ID.opinion, {}, ["interaction.sentiment"])], settings))
      .toEqual({ logged: true, recordIds: [ID.opinion], count: 1, fieldNames: ["interaction.sentiment"], receipt: "field" });
  });

  it("fr_016 hub-wide is never ring-fenced, even with every team scope fenced", () => {
    const allFenced = { ...settings, "access.ringFencedScopes": ["network", "retail-facing"] } as AccessSettings;
    expect(loggedReadOf(user, [row(ID.hubWide, { scope: "hub-wide" })], allFenced)).toMatchObject({ logged: false });
  });

  it("fr_016 a reply with several logged records gives one entry with every id, the count and each field name once", () => {
    const result = loggedReadOf(user, [
      row(ID.plain, {}),
      row(ID.restricted, { sensitivity: "restricted" }, ["interaction.notes"]),
      row(ID.fenced, { scope: "retail-facing" }),
      row(ID.opinion, {}, ["interaction.notes", "interaction.sentiment"]),
    ], settings);
    expect(result).toEqual({
      logged: true, recordIds: [ID.restricted, ID.fenced, ID.opinion], count: 3,
      fieldNames: ["interaction.notes", "interaction.sentiment"], receipt: "sensitivity",
    });
  });
});
