// T030 (F-039 FR-003, FR-015, FR-025, FR-034, NFR-INT-08, FS-DM-07, SIM-CON-08): CON-19's mapping from Dynamics 365
// columns to hub fields is the one in data-model §3.1; a column outside it is not passed on and is named; the
// classification filter drops what the approved classes do not cover, whatever the reply holds (T-MAP-01, T-MAP-02, T-DCF-01).
import { describe, expect, it } from "vitest";
import {
  ACCOUNT_COLUMNS, ACCOUNT_SELECT, CONTACT_COLUMNS, CONTACT_SELECT, mapAccountRow, mapContactRow,
} from "../../connectors/dynamics-365/mapping";

const VIEW = ["public", "general", "general-personal"];
const ACCOUNT_ID = "5eed0391-0000-4000-8000-000000000001";
const CONTACT_ID = "5eed0392-0000-4000-8000-000000000001";

const accountRow = { accountid: ACCOUNT_ID, name: "Synthetic Directorate", websiteurl: "https://directorate.example", address1_city: "Synthetic City" };
const contactRow = {
  contactid: CONTACT_ID, fullname: "Synthetic Person", jobtitle: "Director", emailaddress1: "person@gov-sim.example", telephone1: "0000 000 000",
  _parentcustomerid_value: ACCOUNT_ID,
};

describe("T-MAP-01 the mapping is data-model §3.1", () => {
  it("maps each account column to its hub field and class", () => {
    expect(ACCOUNT_COLUMNS).toEqual([
      { field: "accountId", column: "accountid", dataClass: "general" },
      { field: "organisationName", column: "name", dataClass: "public" },
      { field: "website", column: "websiteurl", dataClass: "public" },
      { field: "city", column: "address1_city", dataClass: "general" },
    ]);
    expect(ACCOUNT_SELECT).toBe("accountid,name,websiteurl,address1_city");
  });

  it("maps each contact column to its hub field and class", () => {
    expect(CONTACT_COLUMNS).toEqual([
      { field: "contactId", column: "contactid", dataClass: "general" },
      { field: "fullName", column: "fullname", dataClass: "general-personal" },
      { field: "positionTitle", column: "jobtitle", dataClass: "general-personal" },
      { field: "workEmail", column: "emailaddress1", dataClass: "general-personal" },
      { field: "workPhone", column: "telephone1", dataClass: "general-personal" },
      { field: "accountId", column: "_parentcustomerid_value", dataClass: "general" },
    ]);
    expect(CONTACT_SELECT).toBe("contactid,fullname,jobtitle,emailaddress1,telephone1,_parentcustomerid_value");
  });

  it("passes every mapped column on when its class is approved, and names nothing as omitted", () => {
    expect(mapAccountRow(accountRow, VIEW)).toEqual({
      item: { accountId: ACCOUNT_ID, organisationName: "Synthetic Directorate", website: "https://directorate.example", city: "Synthetic City" },
      omittedFieldNames: [],
    });
    expect(mapContactRow(contactRow, VIEW)).toEqual({
      item: {
        contactId: CONTACT_ID, fullName: "Synthetic Person", positionTitle: "Director", workEmail: "person@gov-sim.example",
        workPhone: "0000 000 000", accountId: ACCOUNT_ID,
      },
      omittedFieldNames: [],
    });
  });

  it("returns a position title exactly as Dynamics 365 holds it, even when it is out of date (FR-018)", () => {
    expect(mapContactRow({ ...contactRow, jobtitle: "Former Director" }, VIEW).item?.positionTitle).toBe("Former Director");
  });

  it("keeps a null column as null", () => {
    expect(mapAccountRow({ ...accountRow, websiteurl: null, address1_city: null }, VIEW).item).toMatchObject({ website: null, city: null });
  });
});

describe("T-MAP-02 a column outside the mapping is not passed on and is named", () => {
  it.each(["mobilephone", "birthdate", "governmentid"])("%s is left out of a contact and named in omittedFieldNames", (column) => {
    const mapped = mapContactRow({ ...contactRow, [column]: "planted value" }, VIEW);
    expect(JSON.stringify(mapped.item)).not.toContain("planted value");
    expect(mapped.omittedFieldNames).toEqual([column]);
  });

  it("ignores the vendor's own annotations without naming them", () => {
    expect(mapAccountRow({ ...accountRow, "@odata.etag": 'W/"1"' }, VIEW)).toMatchObject({ omittedFieldNames: [] });
  });
});

describe("T-DCF-01 the classification filter drops what the approved classes do not cover", () => {
  it("passes 3 of 3 planted fields absent to the hub, after checking all three are in the input", () => {
    // A restricted value, an opinion and a sensitive value, in columns of a reply a test supplies.
    const planted = { governmentid: "RESTRICTED-PLANT", srih_opinion: "OPINION-PLANT", birthdate: "SENSITIVE-PLANT" };
    const input = { ...contactRow, ...planted };
    for (const value of Object.values(planted)) expect(JSON.stringify(input)).toContain(value);
    const mapped = mapContactRow(input, VIEW);
    for (const value of Object.values(planted)) expect(JSON.stringify(mapped), value).not.toContain(value);
    expect(mapped.omittedFieldNames.sort()).toEqual(["birthdate", "governmentid", "srih_opinion"]);
  });

  it("drops a mapped field whose class is not approved, and names it by its hub field", () => {
    const mapped = mapContactRow(contactRow, ["general"]);
    expect(mapped.item).toEqual({ contactId: CONTACT_ID, accountId: ACCOUNT_ID });
    expect(mapped.omittedFieldNames.sort()).toEqual(["fullName", "positionTitle", "workEmail", "workPhone"]);
  });

  it("drops restricted and opinion fields even when the catalogue lists those classes", () => {
    // Were the mapping ever to carry such a field, a listed class would not let it through (FR-013).
    expect(mapAccountRow(accountRow, ["restricted", "opinion"]).item).toBeUndefined();
  });

  it("returns no item when no field is left, rather than an empty one", () => {
    expect(mapAccountRow(accountRow, [])).toEqual({ item: undefined, omittedFieldNames: ["accountId", "organisationName", "website", "city"] });
  });
});
