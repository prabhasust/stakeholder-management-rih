// T-SEED-06, T-SEED-08 (FR-027, NFR-004; SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-PRN-01,
// SYN-PRN-07, SIM-DAT-01 to SIM-DAT-04, SIM-DAT-09, SIM-PRN-08, FS-DM-07, NFR-SEC-D07): the pack and both seeds carry
// the pack version, two generations give identical hashes, and every new item passes F-003's safety checks and takes
// its texts from the template file.
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runGenerateCommand } from "../../data/synthetic/generate-pack";
import { outlookAddressProblems, validatePackSafety } from "../../data/synthetic/validate-safety";
import { PACK_VERSION } from "../helpers/pack-version";
import { feedsSeed, portalSeed, publicSourcePackItems, type PackedItem } from "../helpers/public-sources-data";

const TEMPLATES_PATH = "data/synthetic/content/public-sources-templates.json";
const FOOTER = "SIMULATED DATA – NOT A REAL COMMUNICATION";
const MARKING = "SIMULATED DATA";

interface Templates {
  policyItemTitles: string[];
  consultationTitles: string[];
  questions: string[];
  paperTitles: string[];
  submissionTexts: string[];
}

// F-045 (T035): items 720003, 720004, 730004 and 740004 take their texts from F-045's own fixed template file, so a text is
// from the templates when it matches this feature's file or F-045's. Each text must still match one template, as before.
const POLICY_WATCH_TEMPLATES_PATH = "data/synthetic/content/policy-watch-templates.json";

const templates = (): Templates => {
  const own = JSON.parse(readFileSync(TEMPLATES_PATH, "utf8")) as Templates;
  const policyWatch = JSON.parse(readFileSync(POLICY_WATCH_TEMPLATES_PATH, "utf8")) as Templates;
  return {
    policyItemTitles: [...own.policyItemTitles, ...policyWatch.policyItemTitles],
    consultationTitles: [...own.consultationTitles, ...policyWatch.consultationTitles],
    questions: [...own.questions, ...policyWatch.questions],
    paperTitles: [...own.paperTitles, ...policyWatch.paperTitles],
    submissionTexts: [...own.submissionTexts, ...policyWatch.submissionTexts],
  };
};

/** A template with each `{placeholder}` turned into "anything", so a filled-in text can be matched back to it. */
function matcherOf(template: string): RegExp {
  const escaped = template.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped.replace(/\{[a-zA-Z]+\}/g, ".+")}$`);
}

const isFromTemplates = (text: unknown, list: string[]): boolean => typeof text === "string" && list.some((template) => matcherOf(template).test(text));

const ofKind = (kind: string): PackedItem[] => publicSourcePackItems().filter((item) => item.kind === kind);

/** One generation into a throwaway folder; returns the hash of each file the test compares. */
function generateOnce(): Record<string, string> {
  const output = join(mkdtempSync(join(tmpdir(), "f037-gen-")), "out");
  const exitCode = runGenerateCommand(
    ["--fixed-seed", "2026-12-01", "--config", "data/synthetic/config/pack.json", "--output", output],
    { stdout: () => undefined, stderr: () => undefined },
    {},
  );
  expect(exitCode).toBe(0);
  const hashOf = (path: string): string => createHash("sha256").update(readFileSync(join(output, path))).digest("hex");
  return {
    pack: hashOf("pack.json"),
    feedsSeed: hashOf("seeds/sys-013.json"),
    portalSeed: hashOf("seeds/sys-023.json"),
    answerKey: hashOf("answer-key/public-sources-answer-key.json"),
    log: hashOf("public-sources-generation-log.json"),
  };
}

describe("T-SEED-06 version and repeatability (FR-027, NFR-004)", () => {
  it("fr_027 the pack and both seeds carry the pack version", () => {
    const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { packVersion: string };

    expect(pack.packVersion).toBe(PACK_VERSION);
    expect(feedsSeed().packVersion).toBe(PACK_VERSION);
    expect(portalSeed().packVersion).toBe(PACK_VERSION);
  });

  it("nfr_004 two generations give identical hashes for the pack, both seeds, the answer key and the log", () => {
    const first = generateOnce();
    const second = generateOnce();

    expect(second).toEqual(first);
  }, 180_000);
});

describe("T-SEED-08 every new item is safe and from the templates (FR-027, SYN-SAF-01)", () => {
  it("syn_saf_01 the items pass F-003's safety checks and there are some", () => {
    const items = publicSourcePackItems();

    expect(items.length).toBeGreaterThan(0);
    expect(validatePackSafety({ items }).reasons).toEqual([]);
  });

  it("syn_saf_02 every address in an item is on gov-sim.example or evo-sim.example", () => {
    const text = JSON.stringify(publicSourcePackItems());

    expect(text).toContain("@gov-sim.example");
    expect(outlookAddressProblems(text)).toEqual([]);
  });

  it("syn_saf_09 each directory change names a person of the screened cast and an organisation of the pack", () => {
    const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { syntheticPersons: Array<{ inventedName: string }>; organisations: Array<{ officialName: string }> };
    const simulation = JSON.parse(readFileSync("data/synthetic/generated/simulation/simulation-cast.json", "utf8")) as { people: Array<{ inventedName: string }> };
    const names = new Set([...pack.syntheticPersons, ...simulation.people].map((person) => person.inventedName));
    const organisations = new Set(pack.organisations.map((organisation) => organisation.officialName));
    const changes = ofKind("directory-change");

    expect(changes.length).toBeGreaterThan(0);
    for (const change of changes) {
      expect(names.has(change.realInterfaceForm.personName as string), change.itemId).toBe(true);
      expect(organisations.has(change.realInterfaceForm.organisationName as string), change.itemId).toBe(true);
    }
  });

  it("sim_dat_09 every item carries the simulated marking and each paper and submission carries the footer", () => {
    const items = publicSourcePackItems();

    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(item.realInterfaceForm.simulatedMarking ?? MARKING, item.itemId).toBe(MARKING);
    for (const item of ofKind("consultation")) expect(item.realInterfaceForm.paperFooter, item.itemId).toBe(FOOTER);
    for (const item of ofKind("submission")) expect(item.realInterfaceForm.text, item.itemId).toContain(FOOTER);
  });

  it("syn_saf_10 every policy title, consultation title, question, paper title and submission text comes from the template file", () => {
    const fixed = templates();

    expect(publicSourcePackItems().length).toBeGreaterThan(0);
    for (const item of ofKind("policy-item")) expect(isFromTemplates(item.realInterfaceForm.title, fixed.policyItemTitles), item.itemId).toBe(true);
    for (const item of ofKind("consultation")) {
      const form = item.realInterfaceForm as { title: string; questions: string[]; paper: { title: string } };
      expect(isFromTemplates(form.title, fixed.consultationTitles), item.itemId).toBe(true);
      expect(isFromTemplates(form.paper.title, fixed.paperTitles), item.itemId).toBe(true);
      for (const question of form.questions) expect(isFromTemplates(question, fixed.questions), `${item.itemId} ${question}`).toBe(true);
    }
    for (const item of ofKind("submission")) expect(isFromTemplates(item.realInterfaceForm.text, fixed.submissionTexts), item.itemId).toBe(true);
  });

  it("syn_prn_07 each template carries the simulated marking and the paper and submission texts carry the footer", () => {
    const fixed = templates();
    const everyTemplate = [...fixed.policyItemTitles, ...fixed.consultationTitles, ...fixed.questions, ...fixed.paperTitles, ...fixed.submissionTexts];

    expect(everyTemplate.length).toBeGreaterThan(0);
    for (const template of everyTemplate) expect(template, template).toContain(MARKING);
    for (const template of fixed.submissionTexts) expect(template, template).toContain(FOOTER);
  });
});
