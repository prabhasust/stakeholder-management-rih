// T-CAT-01 (F-039 FR-013): the shared catalogue reader and the location rule. A placeholder is never Australia, and the
// catalogue is read again on every call, so a changed file is honoured on the next call.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGUE_PATH, readCatalogueEntry, recordedLocationIsAustralia } from "../../connectors/shared/catalogue-entry";

describe("recordedLocationIsAustralia (T-CAT-01)", () => {
  it.each(["Australia", "Australia geography", "australiaeast", "australiasoutheast", "australiacentral", "australiacentral2"])(
    "accepts %s", (location) => expect(recordedLocationIsAustralia(location)).toBe(true));

  it.each(["<must be Australia>", "", undefined, "Australia <tbc>", "New Zealand", "Australia East Asia"])(
    "refuses %s", (location) => expect(recordedLocationIsAustralia(location)).toBe(false));
});

describe("readCatalogueEntry (T-CAT-01)", () => {
  it("reads SYS-015 and SYS-019 as the catalogue holds them: no class, a placeholder location", () => {
    for (const systemId of ["SYS-015", "SYS-019"]) {
      expect(readCatalogueEntry(systemId)).toEqual({ dataClasses: [], residency: "<must be Australia>" });
    }
  });

  it("reads SYS-024: no class, Australia geography", () => {
    expect(readCatalogueEntry("SYS-024")).toEqual({ dataClasses: [], residency: "Australia geography" });
  });

  it("answers no class and no location for a system the catalogue does not list", () => {
    expect(readCatalogueEntry("SYS-999")).toEqual({ dataClasses: [], residency: undefined });
  });

  it("reads the file again on every call", () => {
    const folder = mkdtempSync(join(tmpdir(), "f039-catalogue-"));
    const path = join(folder, "catalogue.yaml");
    const write = (residency: string) => writeFileSync(path, `systems:\n  - id: SYS-015\n    data_classes: [general]\n    residency: ${residency}\n`);
    write("Australia");
    expect(readCatalogueEntry("SYS-015", path)).toEqual({ dataClasses: ["general"], residency: "Australia" });
    write("Sweden");
    expect(readCatalogueEntry("SYS-015", path).residency).toBe("Sweden");
  });

  it("keeps the catalogue path where F-041 had it", () => {
    expect(CATALOGUE_PATH).toBe("governance/semantics/integration-catalogue.yaml");
    expect(readFileSync(CATALOGUE_PATH, "utf8")).toContain("SYS-015");
  });
});
