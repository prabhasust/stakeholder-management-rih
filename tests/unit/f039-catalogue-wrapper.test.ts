// CR-F039-01 (F-039 T008): CON-23's two catalogue functions are wrappers over the shared reader and behave as before.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readCatalogueEntry } from "../../connectors/shared/catalogue-entry";
import { CATALOGUE_PATH, catalogueDataClasses, catalogueResidency } from "../../connectors/saas-product/settings";

describe("CON-23 catalogue wrappers (CR-F039-01)", () => {
  it("answer what the shared reader gives for SYS-017, from the catalogue as it stands", () => {
    const entry = readCatalogueEntry("SYS-017");
    expect(catalogueDataClasses()).toEqual(entry.dataClasses);
    expect(catalogueResidency()).toBe(entry.residency);
  });

  it("read SYS-017 and not the first entry, in a catalogue that lists another system first", () => {
    const path = join(mkdtempSync(join(tmpdir(), "f039-wrapper-")), "catalogue.yaml");
    writeFileSync(path, [
      "systems:",
      "  - id: SYS-015", "    data_classes: [restricted]", "    residency: Sweden",
      "  - id: SYS-017", "    data_classes: [general]", "    residency: Australia",
    ].join("\n"));
    expect(catalogueDataClasses(path)).toEqual(["general"]);
    expect(catalogueResidency(path)).toBe("Australia");
  });

  it("answer no class and no location when the catalogue has no SYS-017", () => {
    const path = join(mkdtempSync(join(tmpdir(), "f039-wrapper-")), "catalogue.yaml");
    writeFileSync(path, "systems:\n  - id: SYS-015\n    data_classes: [general]\n    residency: Australia\n");
    expect(catalogueDataClasses(path)).toEqual([]);
    expect(catalogueResidency(path)).toBeUndefined();
  });

  it("still export CATALOGUE_PATH from the settings module", () => {
    expect(CATALOGUE_PATH).toBe("governance/semantics/integration-catalogue.yaml");
  });
});
