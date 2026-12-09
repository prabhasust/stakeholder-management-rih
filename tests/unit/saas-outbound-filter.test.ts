// F-041 T016: T-DCF-03, T-DCF-04 and T-LOC-01 (FR-010, FR-011; NFR-INT-08, NFR-ARC-02): what may leave the hub.
// The list `["general"]` used here is a test-only value: nothing approves any class for SYS-017.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSaasProductConnector, type SaasConnectorOptions } from "../../connectors/saas-product";
import { simulatedSaasSettings, type SaasSettings } from "../../connectors/saas-product/settings";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import type { DataClass, OutboundRecord } from "../../packages/saas-domain/types";

const ALL_CLASSES: DataClass[] = ["public", "general", "general-personal", "opinion", "sensitive", "restricted", "security", "prohibited"];
const secrets = new LocalVaultStandIn({ "saas-service-key": "test-only-key" });

function gateWith(list: readonly string[], options: SaasConnectorOptions = {}, settings: Partial<SaasSettings> = {}) {
  return createSaasProductConnector(simulatedSaasSettings({ baseUrl: "https://127.0.0.1:9", ...settings }), secrets, {
    testOnlyApprovedDataClasses: () => list,
    ringFencedScopes: async () => ["retail-facing"],
    ...options,
  }).gate;
}

function record(change: Partial<OutboundRecord> = {}, source: Partial<OutboundRecord["source"]> = {}): OutboundRecord {
  return {
    title: "Invented title",
    date: "2026-12-01",
    linkedStakeholderRef: "GOV-001",
    ...change,
    source: { itemRef: "COM-001", scope: "network", sensitivity: "general", dataClass: "general", ...source },
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("T-DCF-04 a class is only ever raised", () => {
  it("ignores an entry lower than the field's own class", async () => {
    const outcome = await gateWith(["public", "general"]).filter(record({ fieldClasses: { linkedStakeholderRef: "public", title: "public" } }));

    expect(outcome).toMatchObject({ status: "filtered", effectiveClasses: { title: "general", date: "general" } });
  });

  it("never keeps the linked stakeholder reference, whatever is approved", async () => {
    const outcome = await gateWith(ALL_CLASSES).filter(record());

    expect(outcome).toMatchObject({ status: "filtered", keptFields: { title: "Invented title", date: "2026-12-01" } });
    expect(JSON.stringify(outcome)).not.toContain("GOV-001");
  });

  it("treats a custom field nobody has classed as prohibited", async () => {
    const outcome = await gateWith(ALL_CLASSES).filter(record({ customFields: [{ name: "unclassed", value: "x" }] }));

    expect(JSON.stringify(outcome)).not.toContain("unclassed");
  });

  it("keeps only approved custom fields, and never security, opinion, restricted or prohibited ones", async () => {
    const names: Record<string, DataClass> = {
      one: "public", two: "general", three: "general-personal", four: "opinion",
      five: "sensitive", six: "restricted", seven: "security", eight: "prohibited",
    };
    const sent = record({ customFields: Object.keys(names).map((name) => ({ name, value: `value of ${name}` })), fieldClasses: names });

    const narrow = await gateWith(["general"]).filter(sent);
    const wide = await gateWith(ALL_CLASSES).filter(sent);

    expect(narrow.status === "filtered" && narrow.keptFields.customFields?.map((field) => field.name)).toEqual(["two"]);
    expect(wide.status === "filtered" && wide.keptFields.customFields?.map((field) => field.name)).toEqual(["one", "two", "three", "five"]);
  });

  it("drops a custom field that repeats a name or takes a hub field's name", async () => {
    const sent = record({
      customFields: [{ name: "title", value: "second title" }, { name: "twice", value: "a" }, { name: "twice", value: "b" }],
      fieldClasses: { twice: "public" },
    });

    const outcome = await gateWith(ALL_CLASSES).filter(sent);

    expect(outcome.status === "filtered" && outcome.keptFields.customFields).toBeFalsy();
  });

  it.each([
    ["a ring-fenced scope", { scope: "retail-facing" }],
    ["a restricted source", { sensitivity: "restricted" as const }],
    ["a source sensitivity nobody knows", { sensitivity: "secret" as never }],
  ])("raises every field to restricted for %s, so nothing is sent", async (_case, source) => {
    expect(await gateWith(ALL_CLASSES).filter(record({}, source))).toEqual({ status: "refused", refusalDetail: "no_field_passes" });
  });

  it("raises every field to at least sensitive for a sensitive source", async () => {
    const sensitive = record({}, { sensitivity: "sensitive" });

    expect(await gateWith(["general"]).filter(sensitive)).toEqual({ status: "refused", refusalDetail: "no_field_passes" });
    expect(await gateWith(["general", "sensitive"]).filter(sensitive)).toMatchObject({ effectiveClasses: { title: "sensitive", date: "sensitive" } });
  });

  it("raises every field to the source's data class", async () => {
    expect(await gateWith(["general"]).filter(record({}, { dataClass: "opinion" }))).toEqual({ status: "refused", refusalDetail: "no_field_passes" });
  });

  it.each([
    ["throws", async (): Promise<string[]> => { throw new Error("unreadable"); }],
    ["returns nothing", async () => undefined],
  ])("sends nothing when the ring-fenced scope setting %s", async (_case, ringFencedScopes) => {
    expect(await gateWith(ALL_CLASSES, { ringFencedScopes }).filter(record())).toEqual({ status: "refused", refusalDetail: "no_field_passes" });
  });

  it("says which field was dropped and its class, never its value", async () => {
    const lines: unknown[] = [];
    await gateWith(["general"], { diagnostics: (line) => lines.push(line) })
      .filter(record({ customFields: [{ name: "colour", value: "very distinctive value" }], fieldClasses: { colour: "opinion" } }));

    expect(lines).toContainEqual({ event: "saas.field.dropped", fieldName: "colour", dataClass: "opinion" });
    expect(lines).toContainEqual({ event: "saas.field.dropped", fieldName: "linkedStakeholderRef", dataClass: "general-personal" });
    expect(JSON.stringify(lines)).not.toContain("distinctive");
  });
});

describe("T-LOC-01 and the order of checks", () => {
  it("refuses a processing location other than Australia", () => {
    expect(gateWith(["general"], {}, { processingLocation: "New Zealand" }).checkTarget()).toBe("location_not_approved");
    expect(gateWith([], { testOnlyProcessingLocation: () => "elsewhere" }).checkTarget()).toBe("location_not_approved");
  });

  it("refuses while no class is approved, which is what the catalogue says today", () => {
    const gate = createSaasProductConnector(simulatedSaasSettings({ baseUrl: "https://127.0.0.1:9" }), secrets).gate;

    expect(gate.checkTarget()).toBe("no_class_approved");
  });

  it("reads the list on every check", () => {
    let list: string[] = ["general"];
    const gate = gateWith([], { testOnlyApprovedDataClasses: () => list });
    expect(gate.checkTarget()).toBe("ok");

    list = [];

    expect(gate.checkTarget()).toBe("no_class_approved");
  });
});

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx|json|ya?ml)$/.test(entry.name) ? [path] : [];
  });
}

describe("T-DCF-03 the test-only values stay in tests", () => {
  it.each(["testOnlyApprovedDataClasses", "testOnlyProcessingLocation"] as const)("throws for %s outside simulated mode under test", (option) => {
    const options = { [option]: () => ["general"] } as unknown as SaasConnectorOptions;
    for (const mode of ["sandbox", "live"] as const) {
      expect(() => createSaasProductConnector(simulatedSaasSettings({ mode }), secrets, options)).toThrow(/test/i);
    }
    vi.stubEnv("NODE_ENV", "production");

    expect(() => createSaasProductConnector(simulatedSaasSettings(), secrets, options)).toThrow(/test/i);
  });

  it("finds no approved list written for SYS-017 outside tests/", () => {
    const writtenList = /(testOnlyApprovedDataClasses|approvedDataClasses)\s*[:=]\s*(\(\)\s*=>\s*)?\[\s*["']/;
    const files = ["connectors/saas-product", "packages/saas-domain", "services/bff/src", "services/background/src", "scripts", "mocks/saas-product"]
      .flatMap(sourceFiles)
      .filter((path) => /saas/i.test(path) || /CON-23|SYS-017/.test(readFileSync(path, "utf8")));

    expect(files.filter((path) => writtenList.test(readFileSync(path, "utf8")))).toEqual([]);
    expect(readFileSync("governance/semantics/integration-catalogue.yaml", "utf8")).toMatch(/- id: SYS-017[\s\S]*?data_classes: \[\]/);
    expect(readFileSync("data/synthetic/seeds/sys-017.json", "utf8")).not.toContain("approvedDataClasses");
  });
});
