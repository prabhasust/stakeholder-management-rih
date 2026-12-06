// T004 (b): the connector's one mapping module (data-model §9 and §11; FR-012, FR-015, CF-03, NFR-INT-08).
// T-MAP-01: each citation address form maps as listed, anything else is `unknown`.
// T-DCF-01 (a): the data-class map is read from the vendor contract's x-data-class, and a contract with a field
// that has no class is refused when it is loaded.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { describe, expect, it } from "vitest";
import { loadVendorContract, mapCitationUrl, VENDOR_CONTRACT_PATH } from "../../connectors/assistant/mapping";

const ORIGINS = {
  hubOrigin: "https://hub.example.test",
  recordStoreOrigin: "https://records.example.test",
  documentSiteOrigin: "https://documents.example.test",
};
const RECORD_ID = "6f1c2b9e-4d2a-4c1e-9f7a-1b2c3d4e5f60";

describe("T-MAP-01 citation addresses become hub identities in one place", () => {
  it("maps a hub record page address to a record", () => {
    expect(mapCitationUrl(`https://hub.example.test/records/interaction/${RECORD_ID}`, ORIGINS))
      .toEqual({ kind: "record", record: { table: "interaction", id: RECORD_ID } });
  });

  it("maps a records-store address of a hub entity set to a record of the canonical table", () => {
    expect(mapCitationUrl(`https://records.example.test/api/data/v9.2/srih_interactions(${RECORD_ID})`, ORIGINS))
      .toEqual({ kind: "record", record: { table: "interaction", id: RECORD_ID } });
    expect(mapCitationUrl(`https://records.example.test/api/data/v9.2/srih_positionversions(${RECORD_ID})`, ORIGINS))
      .toEqual({ kind: "record", record: { table: "position-version", id: RECORD_ID } });
  });

  it("maps a document address of the hub site to a document", () => {
    expect(mapCitationUrl("https://documents.example.test/drives/drive-network/items/sim-DOC-001", ORIGINS))
      .toEqual({ kind: "document", document: { driveId: "drive-network", itemId: "sim-DOC-001" } });
  });

  it.each([
    ["a web page", "https://www.example.com/news/1"],
    ["a hub address naming a table that does not exist", `https://hub.example.test/records/memo/${RECORD_ID}`],
    ["a hub address whose id is not a GUID", "https://hub.example.test/records/interaction/42"],
    ["the hub path on another host", `https://other.example.test/records/interaction/${RECORD_ID}`],
    ["the hub address over plain http", `http://hub.example.test/records/interaction/${RECORD_ID}`],
    ["a records-store entity set outside the hub's srih_ tables", `https://records.example.test/api/data/v9.2/accounts(${RECORD_ID})`],
    ["a records-store address with a path after the row", `https://records.example.test/api/data/v9.2/srih_interactions(${RECORD_ID})/srih_notes`],
    ["a document address with extra path", "https://documents.example.test/drives/drive-network/items/sim-DOC-001/content"],
    ["a script address", "javascript:alert(1)"],
    ["text that is not an address", "see the briefing"],
    ["an empty address", ""],
  ])("maps %s to unknown", (_label, url) => {
    expect(mapCitationUrl(url, ORIGINS)).toEqual({ kind: "unknown" });
  });
});

describe("T-DCF-01 (a) the data-class map comes from the vendor contract", () => {
  it("classes the question text restricted and the request id general, as the contract says", () => {
    const classes = loadVendorContract().outgoingDataClasses;
    expect(classes["activity.text"]).toBe("restricted");
    expect(classes["x-ms-client-request-id"]).toBe("general");
    expect(classes["activity.type"]).toBe("general");
  });

  it("refuses to load a copy of the contract with one field's x-data-class removed, naming the field", () => {
    const document = parse(readFileSync(VENDOR_CONTRACT_PATH, "utf8")) as { components: { schemas: { Activity: { properties: { text: Record<string, unknown> } } } } };
    delete document.components.schemas.Activity.properties.text["x-data-class"];
    const folder = mkdtempSync(join(tmpdir(), "assistant-contract-"));
    const brokenPath = join(folder, "broken.openapi.yaml");
    writeFileSync(brokenPath, stringify(document));
    expect(() => loadVendorContract(brokenPath)).toThrow(/Activity\.text/);
  });
});
