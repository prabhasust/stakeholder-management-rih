// F-034 T007, T-ACTR-01 (CR-03, CR-05, CR-06, CR-07; D-01, D-03 to D-07, D-15): the changed contract files of F-005, F-006,
// F-010, F-013 and F-014 hold the new shapes. Each part is written to fail against today's files; the task that turns
// it green is named in the part's title (T008 schema, T013 access model, T017 navigation, T020 register doors, T026
// record doors). Versions are not pinned: other features took 1.4.0 (F-005) and 1.2.0 (F-014) before F-034 builds, so
// F-034 takes the next free version and this test only checks that the shapes are there.
import { describe, expect, it } from "vitest";
import { loadContractFile, valueAtPointer, type Json } from "../helpers/openapi-refs";

const RECORD_STORE = "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";
const STORE_ACCESS = "specs/006-access-model/contracts/record-store-access.openapi.yaml";
const ACCESS_BFF = "specs/006-access-model/contracts/access-bff.openapi.yaml";
const REGISTER = "specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml";
const RECORDS = "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml";
const PROFILE_SCHEMA = "specs/010-web-app-shell/contracts/environment-profile.schema.json";

const schemas = (file: string): Json => valueAtPointer(loadContractFile(file), "/components/schemas") as Json;
const schemaOf = (file: string, name: string): Json => schemas(file)[name] as Json;
const propertiesOf = (file: string, name: string): Json => (schemaOf(file, name)?.properties ?? {}) as Json;

describe("T-ACTR-01 D-03, D-04: the F-005 contract holds the four new tables (green after T008)", () => {
  const entitySetMap = (): Json => findEntitySetMap();

  /** The contract keeps the entity-set to schema map under one `x-schema-by-entity-set` key; find it wherever it sits. */
  function findEntitySetMap(): Json {
    const stack: unknown[] = [loadContractFile(RECORD_STORE)];
    while (stack.length > 0) {
      const node = stack.pop();
      if (node === null || typeof node !== "object") continue;
      const found = (node as Json)["x-schema-by-entity-set"];
      if (found !== undefined) return found as Json;
      stack.push(...Object.values(node as Json));
    }
    return {};
  }

  it("fr_001 serves srih_interactiontypes and srih_ratingvalues (D-03 item 1)", () => {
    const map = entitySetMap();
    expect(Object.keys(map)).toEqual(expect.arrayContaining(["srih_interactiontypes", "srih_ratingvalues"]));
  });

  it("fr_027 serves srih_measureresults and srih_weeklyactivities (D-04 item 1)", () => {
    const map = entitySetMap();
    expect(Object.keys(map)).toEqual(expect.arrayContaining(["srih_measureresults", "srih_weeklyactivities"]));
  });

  it("fr_003 an interaction's type and sentiment name a reference row, not a setting (D-03 item 2)", () => {
    const interaction = propertiesOf(RECORD_STORE, "Interaction");
    const type = interaction.srih_interactiontype as Json;
    expect(type["x-reference"]).toBe("srih_interactiontype.srih_code");
    expect(type["x-setting"]).toBeUndefined();
    expect((interaction.srih_sentiment as Json).enum).toBeUndefined();
    expect((interaction.srih_sentiment as Json)["x-reference"]).toMatch(/^srih_ratingvalue\.srih_code/);
  });
});

describe("T-ACTR-01 D-05, D-01: log values and the totals class (green after T008 and T013)", () => {
  it("fr_017 the access log entry carries oldValue and newValue as security-class strings of at most 4000 characters", () => {
    const columns = propertiesOf(STORE_ACCESS, "AccessLogEntryCreate");
    for (const column of ["srih_oldvalue", "srih_newvalue"]) {
      const property = columns[column] as Json | undefined;
      expect(property, `AccessLogEntryCreate.${column}`).toBeDefined();
      expect(property?.maxLength).toBe(4000);
      expect(property?.["x-data-class"]).toBe("security");
    }
    for (const field of ["oldValue", "newValue"]) {
      const property = propertiesOf(ACCESS_BFF, "AccessLogEntry")[field] as Json | undefined;
      expect(property, `AccessLogEntry.${field}`).toBeDefined();
      expect(property?.maxLength).toBe(4000);
    }
  });

  it("fr_017 KindClass in the F-006 contract includes totals (D-01 item 1)", () => {
    expect((schemaOf(ACCESS_BFF, "KindClass").enum as string[])).toContain("totals");
  });
});

describe("T-ACTR-01 D-06: the register contract's reference-value doors (green after T020)", () => {
  it("fr_001 the list parameter names the four new lists", () => {
    const list = valueAtPointer(loadContractFile(REGISTER), "/components/parameters/List/schema/enum") as string[];
    expect(list).toEqual(expect.arrayContaining(["topic", "interaction-type", "status-rating", "sentiment"]));
  });

  it("fr_006 a retired value can be reinstated: ReferenceValueChange.active is a plain boolean", () => {
    const active = propertiesOf(REGISTER, "ReferenceValueChange").active as Json;
    expect(active.type).toBe("boolean");
    expect(active.const).toBeUndefined();
  });

  it("fr_002 reorderReferenceValues is a declared write door, and no DELETE is declared on a reference value", () => {
    const paths = (loadContractFile(REGISTER).paths ?? {}) as Record<string, Json>;
    const order = paths["/api/v1/register/reference-values/{list}/order"];
    expect(order?.post).toBeDefined();
    expect((order?.post as Json | undefined)?.operationId).toBe("reorderReferenceValues");
    expect((order?.post as Json | undefined)?.["x-srih-door-kind"]).toBe("write");
    const referencePaths = Object.entries(paths).filter(([path]) => path.includes("/reference-values"));
    for (const [path, item] of referencePaths) expect(item.delete, `DELETE ${path}`).toBeUndefined();
  });
});

describe("T-ACTR-01 D-07: navigation and the environment profile (green after T017)", () => {
  it("fr_029 the profile schema lists the access-report item key", () => {
    const text = JSON.stringify(loadContractFile(PROFILE_SCHEMA));
    expect(text).toContain("\"access-report\"");
  });
});

describe("T-ACTR-01 D-15: names of codes on a record (green after T026)", () => {
  it("fr_005 RecordView.referenceNames is closed, and only the sentiment name is opinion class (G3 item 2)", () => {
    const names = propertiesOf(RECORDS, "RecordView").referenceNames as Json | undefined;
    expect(names, "RecordView.referenceNames").toBeDefined();
    expect(names?.additionalProperties).toBe(false);
    const keys = Object.keys((names?.properties ?? {}) as Json).sort();
    expect(keys).toEqual(["category", "interactionType", "sentiment"]);
    for (const key of keys) {
      const entry = (names?.properties as Json)[key] as Json;
      expect(entry["x-data-class"], key).toBe(key === "sentiment" ? "opinion" : "general");
    }
  });
});
