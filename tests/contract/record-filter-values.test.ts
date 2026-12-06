// F-013 FR-011, FR-012, FR-030; record-door-conventions.md RDC-03 ("values are compared as plain text"); PR feedback 1
// B3. A list filter value never reaches the record store's `$filter` as query syntax: a lookup value is taken only when
// it is an id, a choice value only when it is one of the field's declared keys. CON-08 refuses anything else when it
// builds the term, and the list door asks the same rule before the store is asked (the door's 400 is in
// tests/system/record-door-limits.test.ts).
import { describe, expect, it } from "vitest";
import { equalsTerm, FieldError, isFilterValueAccepted, withoutSecuredNulls } from "../../connectors/record-store/mapping";

const AN_ID = "3f0c2a4e-8d1b-4c6a-9e2f-1a2b3c4d5e6f";
/** The reviewer's case: an id followed by query syntax that would test a column's content. */
const ID_WITH_QUERY = `${AN_ID} or contains(srih_description,'x')`;

describe("a lookup filter value (issue.category, a link to a category)", () => {
  it("fr_012 an id is taken, and written as an id", () => {
    expect(isFilterValueAccepted("issue", "category", AN_ID)).toBe(true);
    expect(equalsTerm("issue", "category", AN_ID)).toBe(`_srih_category_value eq ${AN_ID}`);
  });

  it.each([
    ["the reviewer's id followed by query syntax", ID_WITH_QUERY],
    ["plain words", "community"],
    ["a quote", "x' or 1 eq 1 or 'x"],
    ["an empty value", ""],
  ])("fr_030 %s is refused, and CON-08 builds no term", (_case, value) => {
    expect(isFilterValueAccepted("issue", "category", value)).toBe(false);
    expect(() => equalsTerm("issue", "category", value)).toThrow(FieldError);
  });
});

describe("a choice filter value (sensitivity: general, sensitive, restricted)", () => {
  it("fr_012 a declared key is taken, and written as its option value", () => {
    expect(isFilterValueAccepted("issue", "sensitivity", "restricted")).toBe(true);
    expect(equalsTerm("issue", "sensitivity", "restricted")).toBe("srih_sensitivity eq 100000002");
  });

  it.each([
    ["an unknown key", "secret"],
    ["a key followed by query syntax", "general or srih_sensitivity eq 100000002"],
    ["a key in another case", "Restricted"],
  ])("fr_030 %s is refused, never written as `undefined`", (_case, value) => {
    expect(isFilterValueAccepted("issue", "sensitivity", value)).toBe(false);
    expect(() => equalsTerm("issue", "sensitivity", value)).toThrow(FieldError);
  });
});

describe("a secured column that reads as null (PR feedback 1 B7, CR-F013-06)", () => {
  it("rs_10 a column the contract marks x-secured is left out of the reply check when null, whatever its data class", () => {
    // issue.description is of class sensitive and secured; a user without the column profile reads it as null.
    expect(withoutSecuredNulls("issue", { srih_issueid: AN_ID, srih_description: null, srih_title: "A title" }))
      .toEqual({ srih_issueid: AN_ID, srih_title: "A title" });
  });

  it("rs_10 a column that is not secured keeps its null, so the contract check still sees it", () => {
    expect(withoutSecuredNulls("issue", { srih_issueid: AN_ID, srih_stateofplay: null }))
      .toEqual({ srih_issueid: AN_ID, srih_stateofplay: null });
  });
});

describe("a plain text filter value (issue.status)", () => {
  it("rdc_03 is quoted as text, a quote inside doubled, so it can never end the text", () => {
    expect(isFilterValueAccepted("issue", "status", "open' or 'x")).toBe(true);
    expect(equalsTerm("issue", "status", "open' or 'x")).toBe("srih_status eq 'open'' or ''x'");
  });
});
