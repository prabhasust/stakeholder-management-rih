// F-045 T027 (T-PACK-03 version and build half, T-PACK-05, T-PACK-06; FR-020, FR-021, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10,
// SIM-DAT-01, SIM-DAT-02, SIM-DAT-04, SIM-DAT-09, FS-DM-07, NFR-SEC-D07, SYN-SEED-04, SYN-CHK-08): every seed carries the new minor
// version; two builds are identical; every new item uses the screened cast only, real organisation names, the simulated-data marking
// and no government, financial or health identifier; every text comes from the template file; the items earlier features' tests use are
// still present; the Local counts reconcile within 5 %; every mock seed is re-derived.
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runGenerateCommand } from "../../../data/synthetic/generate-pack";
import { runReconcileCommand } from "../../../data/synthetic/reconcile-local-pack";
import { outlookAddressProblems, validatePackSafety } from "../../../data/synthetic/validate-safety";
import { PACK_VERSION } from "../../helpers/pack-version";

const TEMPLATES = "data/synthetic/content/policy-watch-templates.json";
const SEEDS = "data/synthetic/seeds";
const PACK = "data/synthetic/generated/pack.json";
const MARKING = "SIMULATED DATA";

interface PackItem { itemId: string; kind: string; seedTargets: string[]; realInterfaceForm: Record<string, unknown>; mockSeedForm: Record<string, unknown> }
interface Templates { policyItemTitles: string[]; consultationTitles: string[]; questions: string[]; paperTitles: string[]; issueTitles: string[]; wrongFormReceiptInputs: string[] }

const pack = () => JSON.parse(readFileSync(PACK, "utf8")) as { packVersion: string; items: PackItem[]; syntheticPersons: Array<{ inventedName: string }>; organisations: Array<{ officialName: string }> };
const templates = (): Templates => JSON.parse(readFileSync(TEMPLATES, "utf8")) as Templates;

const NEW_FEED = /^PACK-ITEM-(72|73|74)\d{4}$/;
const isNewFeedItem = (item: PackItem): boolean => NEW_FEED.test(item.itemId) && Number(item.itemId.slice(-6)) > ({ 72: 720002, 73: 730003, 74: 740003 } as Record<string, number>)[item.itemId.slice(10, 12)];
const isNewRecordRow = (item: PackItem): boolean => /^PACK-(PER|ISS|LNK)-8\d{4}$/.test(item.itemId);
const newItems = (): PackItem[] => pack().items.filter((item) => isNewFeedItem(item) || isNewRecordRow(item));

const matcherOf = (template: string): RegExp => new RegExp(`^${template.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\\\{[a-zA-Z]+\\\}|\{[a-zA-Z]+\}/g, ".+")}$`);
const isFromTemplates = (text: unknown, list: string[]): boolean => typeof text === "string" && list.some((template) => matcherOf(template).test(text));

function generateOnce(): Record<string, string> {
  const output = join(mkdtempSync(join(tmpdir(), "f045-gen-")), "out");
  const exitCode = runGenerateCommand(["--fixed-seed", "2026-12-01", "--config", "data/synthetic/config/pack.json", "--output", output], { stdout: () => undefined, stderr: () => undefined }, {});
  expect(exitCode).toBe(0);
  const hashOf = (path: string): string => createHash("sha256").update(readFileSync(join(output, path))).digest("hex");
  return {
    pack: hashOf("pack.json"), records: hashOf("seeds/sys-006.json"), feeds: hashOf("seeds/sys-013.json"), portal: hashOf("seeds/sys-023.json"),
    answerKey: hashOf("answer-key/policy-watch-answer-key.json"), log: hashOf("policy-watch-generation-log.json"),
  };
}

describe("T-PACK-03 version and build (fr_020, nfr_004)", () => {
  it("fr_020 the pack and every seed in data/synthetic/seeds/ record the new minor version", () => {
    expect(pack().packVersion).toBe(PACK_VERSION);
    const files = readdirSync(SEEDS).filter((name) => name.endsWith(".json"));
    expect(files.length).toBeGreaterThan(20);
    for (const file of files) expect((JSON.parse(readFileSync(join(SEEDS, file), "utf8")) as { packVersion: string }).packVersion, file).toBe(PACK_VERSION);
  });

  it("nfr_004 two generations from the same configuration and seed give identical hashes", () => {
    expect(generateOnce()).toEqual(generateOnce());
  }, 300_000);
});

describe("T-PACK-05 every new item is safe and from the templates (fr_020, syn_saf_01)", () => {
  it("syn_saf_01 there are new items, and they pass F-003's safety checks", () => {
    const items = newItems();
    expect(items.length).toBeGreaterThan(0);
    expect(validatePackSafety({ items } as never).reasons).toEqual([]);
  });

  it("syn_saf_02 every address in a new item is on a simulation domain", () => {
    expect(outlookAddressProblems(JSON.stringify(newItems()))).toEqual([]);
  });

  it("syn_saf_09 each new person is of the screened cast and each organisation name is a real name of the pack", () => {
    const names = new Set(pack().syntheticPersons.map((person) => person.inventedName));
    const organisations = new Set(pack().organisations.map((organisation) => organisation.officialName));
    const feed = newItems().filter(isNewFeedItem).filter((item) => typeof item.realInterfaceForm.organisationName === "string");
    expect(feed.length).toBeGreaterThan(0);
    for (const item of feed) expect(organisations.has(item.realInterfaceForm.organisationName as string), item.itemId).toBe(true);
    const people = newItems().filter((item) => item.itemId.startsWith("PACK-PER-"));
    for (const person of people) expect(names.has(String(person.mockSeedForm.fullname)) || String(person.mockSeedForm.fullname).startsWith("SIMULATED"), person.itemId).toBe(true);
  });

  it("sim_dat_01 each new item and each text carries the simulated-data marking where the contract has a place for it", () => {
    for (const item of newItems().filter(isNewFeedItem).filter((candidate) => candidate.kind !== "submission")) {
      expect(JSON.stringify(item.realInterfaceForm), item.itemId).toContain(MARKING);
    }
  });

  it("syn_prn_07 every feed text comes from the template file", () => {
    const list = templates();
    const feed = newItems().filter(isNewFeedItem);
    expect(feed.length).toBeGreaterThan(0);
    for (const item of feed) {
      if (item.kind === "policy-item") expect(isFromTemplates(item.realInterfaceForm.title, list.policyItemTitles), item.itemId).toBe(true);
      if (item.kind === "consultation") {
        expect(isFromTemplates(item.realInterfaceForm.title, list.consultationTitles), item.itemId).toBe(true);
        for (const question of item.realInterfaceForm.questions as string[]) expect(list.questions, item.itemId).toContain(question);
      }
    }
    for (const issue of newItems().filter((item) => item.itemId.startsWith("PACK-ISS-"))) expect(isFromTemplates(issue.mockSeedForm.srih_title, list.issueTitles), issue.itemId).toBe(true);
  });

  it("syn_saf_10 no new item holds a government, financial or health identifier (a long digit run, a tax or card or medical number)", () => {
    // The choice-option numbers of a record's scope and sensitivity (100000000 and up) are table codes, not identifiers.
    const text = JSON.stringify(newItems()).replace(/"srih_(scope|sensitivity)":\d+|PACK-[A-Z]+-\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d{4}-\d{2}-\d{2}T[\d:.]+Z|RCPT-[A-Z0-9]{8}/g, "");
    expect(text).not.toMatch(/\b\d{9,}\b/);
    expect(text).not.toMatch(/\b(tfn|abn|medicare|passport|bsb|credit card)\b/i);
  });
});

describe("T-PACK-06 nothing earlier is lost, and the Local counts hold (fr_021, syn_chk_08)", () => {
  it("fr_021 the items earlier features' tests use are still present", () => {
    const ids = new Set(pack().items.map((item) => item.itemId));
    for (const id of ["PACK-ITEM-720001", "PACK-ITEM-720002", "PACK-ITEM-730001", "PACK-ITEM-730002", "PACK-ITEM-730003", "PACK-ITEM-740001", "PACK-ITEM-740002", "PACK-ITEM-740003", "PACK-ISS-60001"]) {
      expect(ids.has(id), id).toBe(true);
    }
  });

  it("fr_021 the Local pack's 10 organisations, 40 people and 150 interactions still reconcile within 5 %", () => {
    // The same command `npm run reconcile` runs: exit 0 when every required value (the Local counts among them) is met.
    const lines: string[] = [];
    const exitCode = runReconcileCommand(
      ["--pack", "data/synthetic/generated", "--seeds", SEEDS, "--required-values", "data/synthetic/reconciliation/local-required-values.json"],
      { stdout: (text) => lines.push(text), stderr: (text) => lines.push(text) },
    );
    expect(lines.length).toBeGreaterThan(0);
    expect(exitCode, lines.filter((line) => !/ pass /.test(line)).join("")).toBe(0);
  });

  it("syn_seed_04 every mock seed starts from a re-derived file: each has the same pack version as the pack", () => {
    const names = readdirSync(SEEDS).filter((name) => name.endsWith(".json"));
    expect(names.length).toBeGreaterThan(20);
    for (const name of names) expect((JSON.parse(readFileSync(join(SEEDS, name), "utf8")) as { packVersion: string }).packVersion, name).toBe(pack().packVersion);
  });
});
