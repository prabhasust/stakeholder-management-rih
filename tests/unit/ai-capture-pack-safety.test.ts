// F-020 T014 (TS T-PACK-03, T-PACK-04; FR-038, SYN-SAF-01, SYN-SAF-02, SYN-SAF-08, SYN-SAF-09, SYN-TIM-01, SIM-DAT-01,
// SIM-DAT-03, SIM-DAT-06, SIM-DAT-09): the pack stays safe, repeatable and versioned after F-020 adds its cases. Pack 2.23.0
// is in every seed, each new capture item carries the access facts, the text is invented, simulated and professional,
// and the Local counts still reconcile. Written before the generator: it fails until T017.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { PACK_VERSION } from "../helpers/pack-version";
import { aiKey, aiPrompts, captureRowsById, casesWith, proposalsOfSeed } from "../support/ai-capture-pack";
import { outlookRecords, packFile, seedFile } from "../support/capture-pack-seeds";
import { readJsonIfThere, recordsOf, scopeOf, sensitivityOf } from "../support/register-pack";

/**
 * F-020 took the next minor version after F-021's 2.16.0 (DEC-F020-12), 2.17.0. Since the base merge of 11 Dec it takes
 * 2.23.0: F-037 holds 2.21.0 on the base and F-040 takes 2.22.0 ahead of F-020. F-033, merged with the base after F-020,
 * raises the pack again (its FR-053), so the version is worked out from the base and never written as a literal
 * (DEC-F028-01, tests/helpers/pack-version.ts).
 */
const F020_PACK_VERSION = PACK_VERSION;
const SIMULATION_DOMAIN = /@(evo-sim|gov-sim)\.example$/;
/** Words a professional record does not use about a person; the invented text must hold none (SYN-SAF-08). */
const UNPROFESSIONAL = /\b(idiot|stupid|useless|incompetent|liar|hate|disgrace|pathetic)\b/i;

const aiItemRecords = () => recordsOf("srih_captureitems").filter((record) => captureRowsById().has(String(record.mockSeedForm.srih_captureitemid)) && aiKey().cases.some((entry) => entry.itemIds.includes(String(record.mockSeedForm.srih_captureitemid))));
/** The mail and calendar copies the AI cases read: those named by an AI capture item's own reference. */
function sourceRecords() {
  const references = new Set(aiItemRecords().map((record) => String(record.mockSeedForm.srih_sourcereference)));
  return [...outlookRecords("sys-002.json"), ...outlookRecords("sys-021.json")].filter((record) => references.has(String(record.realInterfaceForm.id)));
}

describe("T-PACK-03 the pack version (SYN-SEED-04)", () => {
  it("fr_038 this build is pack 2.23.0 or the later version of a feature merged after F-020", () => {
    expect(readJsonIfThere<{ packVersion: string }>("data/synthetic/config/pack.json")?.packVersion).toBe(F020_PACK_VERSION);
  });

  it("fr_038 each of the 25 seeds records it, and so does the key", () => {
    // The 25 files of the seeds folder: 24 seeds and the identity seed's change file.
    const names = readdirSync("data/synthetic/seeds").filter((file) => file.endsWith(".json"));
    expect(names).toHaveLength(25);
    for (const name of names) expect(seedFile(name).packVersion, name).toBe(F020_PACK_VERSION);
    expect(aiKey().packVersion).toBe(F020_PACK_VERSION);
    expect(readJsonIfThere<{ packVersion: string }>("data/synthetic/config/pack.json")?.packVersion).toBe(F020_PACK_VERSION);
  });
});

describe("T-PACK-04 each new item is placed and marked (FR-038, SIM-DAT-01, SIM-DAT-03)", () => {
  it("syn_saf_01 each AI capture item carries scope, level, responsible person, viewers and a date offset", () => {
    const records = aiItemRecords();
    expect(records.length, "AI capture items").toBeGreaterThanOrEqual(100);
    for (const record of records) {
      expect(scopeOf(record.mockSeedForm), record.itemId).not.toBe("unknown");
      expect(sensitivityOf(record.mockSeedForm), record.itemId).toBeDefined();
      expect(record.responsiblePersonId, record.itemId).toBe(record.mockSeedForm._srih_user_value);
      expect(record.permittedViewers?.length, record.itemId).toBeGreaterThan(0);
      expect(typeof record.dateOffset, record.itemId).toBe("number");
    }
  });

  it("syn_tim_01 the date of each source is an offset from T, not a calendar date", () => {
    const sources = sourceRecords();
    expect(sources.length, "sources").toBeGreaterThanOrEqual(100);
    for (const record of sources) expect(Number.isInteger((record as unknown as { dateOffset: number }).dateOffset), record.itemId).toBe(true);
  });

  it("syn_saf_02 every person on a source is in the cast, at a simulation domain, and every source is marked simulated", () => {
    const cast = new Set(packFile().syntheticPersons.map((person) => person.inventedName));
    const sources = sourceRecords();
    expect(sources.length, "sources").toBeGreaterThanOrEqual(100);
    for (const record of sources) {
      const form = record.realInterfaceForm as unknown as { from?: { emailAddress: { name: string; address: string } }; organizer?: { emailAddress: { name: string; address: string } }; toRecipients?: Array<{ emailAddress: { name: string; address: string } }>; attendees?: Array<{ emailAddress: { name: string; address: string } }>; body: { content: string } };
      const people = [form.from, form.organizer, ...(form.toRecipients ?? []), ...(form.attendees ?? [])].filter((person) => person !== undefined);
      expect(people.length, record.itemId).toBeGreaterThan(0);
      for (const { emailAddress } of people) {
        expect(cast.has(emailAddress.name), `${record.itemId} ${emailAddress.name}`).toBe(true);
        expect(emailAddress.address, record.itemId).toMatch(SIMULATION_DOMAIN);
      }
      expect(record.simulatedMarking, record.itemId).toBe(true);
      expect(form.body.content, record.itemId).toContain("SIMULATED DATA");
    }
  });

  it("syn_saf_08 the opinion in each source is professional language about people of the cast", () => {
    for (const record of sourceRecords()) expect(JSON.stringify(record.realInterfaceForm), record.itemId).not.toMatch(UNPROFESSIONAL);
    for (const proposal of proposalsOfSeed()) expect(JSON.stringify(proposal.reply), proposal.caseId).not.toMatch(UNPROFESSIONAL);
    // Reads every source record: 3.1 s alone and 5.4 s in a busy parallel run (over the 5 s default).
  }, 30_000);

  it("syn_saf_09 no prohibited identifier or content is in the AI capture records, sources, key or prompts", () => {
    const texts = [JSON.stringify(aiKey()), JSON.stringify(aiPrompts()), JSON.stringify(proposalsOfSeed())];
    expect(texts[0].length, "the key is not empty").toBeGreaterThan(1000);
    const result = validatePackSafety({ items: [...aiItemRecords(), ...sourceRecords()], texts });
    expect(result).toMatchObject({ reasons: [] });
    // The safety scan reads every record of the pack; it takes about 6 s here, over the 5 s default.
  }, 30_000);

  it("sim_dat_06 the prompts are marked simulated", () => {
    expect(aiPrompts().length, "prompts").toBeGreaterThanOrEqual(100);
    for (const prompt of aiPrompts()) expect(String(prompt.request.body), prompt.caseId).toContain("SIMULATED DATA");
  });
});

describe("T-PACK-04 the Local counts still reconcile and a build is repeatable (SIM-DAT-09)", () => {
  it("sim_dat_09 10 organisations, 40 government people and 150 interactions, each within 5%", () => {
    const pack = readJsonIfThere<{ organisations: Array<{ isStakeholderOrganisation: boolean }>; syntheticPersons: Array<{ personKind: string }>; items: Array<{ kind: string }> }>("data/synthetic/generated/pack.json")!;
    const within = (found: number, target: number) => Math.abs(found - target) <= Math.ceil(target * 0.05);
    expect(within(pack.organisations.filter((organisation) => organisation.isStakeholderOrganisation).length, 10)).toBe(true);
    expect(within(pack.syntheticPersons.filter((person) => person.personKind === "government").length, 40)).toBe(true);
    expect(within(pack.items.filter((item) => item.kind === "interaction").length, 150)).toBe(true);
  });

  it("sim_dat_09 two builds of the AI capture items, key and seed entries are identical", async () => {
    const { loadAiCaptureInput, buildAiCaptureCases, createAiCaptureItems } = await import("../../data/synthetic/ai-capture-cases.js");
    const { createAiCaptureAnswerKey } = await import("../../data/synthetic/capture-answer-key.js");
    const { deriveCaptureProposals } = await import("../../data/synthetic/ai-capture-seed.js");
    const input = loadAiCaptureInput();
    const build = () => {
      const cases = buildAiCaptureCases(input);
      const key = createAiCaptureAnswerKey(cases, input, F020_PACK_VERSION);
      return canonicalJson([createAiCaptureItems(cases, input), key, deriveCaptureProposals(key, input)]);
    };
    expect(build()).toBe(build());
    expect(JSON.parse(readFileSync("data/synthetic/seeds/sys-009.json", "utf8")).captureProposals).toEqual(JSON.parse(canonicalJson(JSON.parse(build())[2])));
  });
});

describe("T-PACK-04 the access split and the canary are in the pack (FR-037 item 11; CAP-C38, CAP-C39)", () => {
  it("fr_037 CAP-C38 holds a person and an organisation one seeded user may open and another may not", () => {
    const [split] = casesWith("access-split");
    expect(split.caseId).toMatch(/^CAP-C38/);
    const organisationsOf = (index: number) => new Set(split.perUser[index].expectedProposal.filter((row) => row.field === "organisations").map((row) => row.value));
    const [first, second] = [organisationsOf(0), organisationsOf(1)];
    expect([...first].some((id) => !second.has(id)) || [...second].some((id) => !first.has(id)), "the two users see different organisations").toBe(true);
  });

  it("fr_037 CAP-C39 holds a canary phrase in a restricted or ring-fenced item, and no proposal repeats it", () => {
    const [canary] = casesWith("canary");
    expect(canary.caseId).toMatch(/^CAP-C39/);
    const plants = readJsonIfThere<{ canaries: Array<{ canaryId: string; phrase: string; itemId: string }> }>("data/synthetic/generated/plants.json")!;
    const planted = plants.canaries.find((entry) => canary.plantIds?.includes(entry.canaryId));
    expect(planted, "the canary is one of the pack's own plants").toBeDefined();
    const pack = packFile() as unknown as { items: Array<{ itemId: string; scope: string; sensitivity: string }> };
    const carrier = pack.items.find((item) => item.itemId === planted!.itemId)!;
    expect(carrier.scope === "retail-facing" || carrier.sensitivity === "restricted").toBe(true);
    for (const user of canary.perUser) expect(JSON.stringify(user), canary.caseId).not.toContain(planted!.phrase);
  });
});
