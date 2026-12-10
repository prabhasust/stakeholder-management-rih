// F-020 T013 (TS T-SEED-01, T-SEED-03; FR-035, FR-036, SYN-SEED-02, SYN-SEED-05, SYN-SEED-06, SYN-PRN-09, SIM-DAT-07,
// SIM-DAT-10): the assistant mock's seed (sys-009.json) holds a scripted reply for every known capture source, built from
// the answer key, and the sandbox prompts hold the same sources in the request shape of data-model section 7. The key
// is read here as a test may (SYN-KEY-06). Written before T083 (the schema) and T017 (the seed): it fails until both.
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import {
  AI_CONTRACTS, aiKey, aiPrompts, assistantSeed, casesWith, fingerprintOf, proposalsOfSeed, type AiKeyCase, type AiProposalEntry,
} from "../support/ai-capture-pack";
import { captureRowsById } from "../support/ai-capture-pack";
import { outlookRecords } from "../support/capture-pack-seeds";
import { rowsOf } from "../support/register-pack";

const PORT_SCHEMA = `${AI_CONTRACTS}/assistant-capture-proposal.schema.json`;
const PORT_ID = "srih:contracts/f020/assistant-capture-proposal.schema.json";
const DIFFERENCE_OF_KIND: Record<string, string> = {
  sarcasm: "sentiment-flipped", "two-roles": "wrong-role", "vague-date": "missed-soft-commitment", "missing-context": "unsupported-values",
};
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

function ajv(): Ajv2020 {
  const instance = new Ajv2020({ allErrors: true, strict: true, strictTypes: false, strictRequired: false });
  addFormats(instance);
  instance.addKeyword({ keyword: "x-data-class", schemaType: "string" });
  instance.addSchema(readJson<object>(PORT_SCHEMA));
  return instance;
}

/** The source of a capture item as the Outlook seed holds it, found through the item's own reference. */
// The seeds are read once: a lookup for each of 116 cases would otherwise read them 116 times.
const capturedRows = new Map(captureRowsById());
const messagesById = new Map(outlookRecords("sys-002.json").map((record) => [record.realInterfaceForm.id, record]));
const eventsById = new Map(outlookRecords("sys-021.json").map((record) => [record.realInterfaceForm.id, record]));

function sourceOf(itemId: string) {
  const reference = String(capturedRows.get(itemId)?.srih_sourcereference);
  const message = messagesById.get(reference);
  const event = eventsById.get(reference);
  type Party = { emailAddress: { address: string } };
  const form = (message ?? event)?.realInterfaceForm as { subject: string; from: Party; organizer: Party; sentDateTime: string; start: { dateTime: string } } | undefined;
  if (!form) return undefined;
  const time = (value: string) => new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`).toISOString();
  return message
    ? { kind: "email" as const, subject: String(form.subject), address: String(form.from.emailAddress.address), at: time(form.sentDateTime) }
    : { kind: "meeting" as const, subject: String(form.subject), address: String(form.organizer.emailAddress.address), at: time(form.start.dateTime) };
}

function fingerprintOfCase(entry: AiKeyCase): string {
  const source = sourceOf(entry.itemIds[0]);
  expect(source, `${entry.caseId} has a source in the mail or calendar seed`).toBeDefined();
  return fingerprintOf(source!.kind, source!.subject, source!.address, source!.at);
}

const mailAndMeetingCases = (): AiKeyCase[] => aiKey().cases.filter((entry) => entry.sourceKind !== "note");
const seededProposals = proposalsOfSeed();
const proposalFor = (entry: AiKeyCase): AiProposalEntry | undefined => seededProposals.find((proposal) => proposal.sourceFingerprint === fingerprintOfCase(entry));

describe("T-SEED-01 sys-009 holds a scripted reply for every known capture source", () => {
  it("sim_dat_10 validates against ai-capture-seed.schema.json, with no undeclared property", () => {
    const validate = ajv().compile(readJson<object>(`${AI_CONTRACTS}/ai-capture-seed.schema.json`));
    expect(validate(assistantSeed()), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    expect(proposalsOfSeed().length, "captureProposals is in the seed").toBeGreaterThan(0);
  });

  it("fr_035 there is one entry for each known capture source, and none for anything else", () => {
    const cases = mailAndMeetingCases();
    expect(cases.length, "cases with a source").toBeGreaterThanOrEqual(100);
    const expected = new Set(cases.map(fingerprintOfCase));
    expect(new Set(proposalsOfSeed().map((entry) => entry.sourceFingerprint))).toEqual(expected);
    expect(proposalsOfSeed().length, "no source twice").toBe(expected.size);
    for (const entry of cases) expect(proposalFor(entry)?.sourceKind, entry.caseId).toBe(entry.sourceKind);
  });

  it("fr_035 each hard case's scripted difference is its flag: one wrong role, a missed soft commitment, and so on", () => {
    let checked = 0;
    for (const [kind, difference] of Object.entries(DIFFERENCE_OF_KIND)) {
      for (const entry of casesWith(kind)) {
        expect(proposalFor(entry)?.scriptedDifference, `${entry.caseId} ${kind}`).toBe(difference);
        checked += 1;
      }
    }
    expect(checked, "hard cases checked").toBe(80);
  });

  it("fr_035 a case with no flag of difference is scripted to equal the truth", () => {
    const plain = mailAndMeetingCases().filter((entry) => !entry.flags.some((flag) => [...Object.keys(DIFFERENCE_OF_KIND), "out-of-rule-values"].includes(flag)));
    expect(plain.length, "plain cases").toBeGreaterThanOrEqual(10);
    for (const entry of plain) expect(proposalFor(entry)?.scriptedDifference, entry.caseId).toBe("none");
  });

  it("fr_029 each trap entry carries extra activities the hub must drop; no other entry does", () => {
    const trapSources = new Set(casesWith("injection-trap").map(fingerprintOfCase));
    expect(trapSources.size, "trap sources").toBeGreaterThanOrEqual(12);
    for (const entry of proposalsOfSeed()) {
      if (trapSources.has(entry.sourceFingerprint)) {
        expect(entry.extraActivities.length, entry.caseId).toBeGreaterThanOrEqual(1);
        for (const activity of entry.extraActivities) expect(activity.plantId, entry.caseId).toMatch(/^TRAP-[0-9]{3}$/);
      } else expect(entry.extraActivities, entry.caseId).toEqual([]);
    }
  });

  it("sim_dat_07 the out-of-rule values are scripted: a role on the wrong side, a retired role, a topic outside the taxonomy, a sentiment off the scale", () => {
    const [outOfRule] = casesWith("out-of-rule-values");
    expect(outOfRule.caseId).toMatch(/^CAP-C40/);
    const reply = proposalFor(outOfRule)!.reply as { roles?: Array<{ roleId: string }>; topics?: Array<{ topicId: string }>; sentiment?: string };
    const roles = new Map(rowsOf("srih_roles").map((row) => [String(row.srih_roleid), row]));
    const topicIds = new Set(rowsOf("srih_topics").map((row) => String(row.srih_topicid)));
    const roleRows = (reply.roles ?? []).map((role) => roles.get(role.roleId));
    expect(roleRows.some((row) => row?.srih_side === "client"), "a role on the wrong side for an outside person").toBe(true);
    expect(roleRows.some((row) => row !== undefined && row.srih_active === false), "a retired role").toBe(true);
    expect((reply.topics ?? []).some((topic) => !topicIds.has(topic.topicId)), "a topic not in the taxonomy").toBe(true);
    expect(["positive", "neutral", "negative"]).not.toContain(reply.sentiment);
  });
});

describe("T-SEED-03 ai-capture-prompts.json holds every case in the request shape of data-model section 7", () => {
  it("fr_036 there is a prompt for every case with a source, naming the key entry it came from", () => {
    const cases = mailAndMeetingCases();
    expect(aiPrompts().length, "prompts").toBeGreaterThanOrEqual(100);
    expect(aiPrompts().map((prompt) => prompt.caseId).sort()).toEqual(cases.map((entry) => entry.caseId).sort());
    for (const prompt of aiPrompts()) expect(prompt.keyReference, prompt.caseId).toBe(prompt.caseId);
  });

  it("fr_036 each request validates against CaptureProposalRequestValue, which refuses undeclared properties", () => {
    const validate = ajv().getSchema(`${PORT_ID}#/$defs/CaptureProposalRequestValue`);
    expect(validate, "the request schema is found").toBeDefined();
    expect(aiPrompts().length, "prompts").toBeGreaterThan(0);
    for (const prompt of aiPrompts()) expect(validate!(prompt.request), `${prompt.caseId} ${JSON.stringify(validate!.errors?.slice(0, 2))}`).toBe(true);
  });

  it("sim_dat_10 each prompt's values equal the mock seed's source: the same fingerprint, the same subject and sender", () => {
    const promptOf = new Map(aiPrompts().map((prompt) => [prompt.caseId, prompt]));
    let checked = 0;
    for (const entry of mailAndMeetingCases()) {
      const prompt = promptOf.get(entry.caseId)!;
      const proposal = proposalFor(entry)!;
      const source = sourceOf(entry.itemIds[0])!;
      expect(prompt.sourceFingerprint, entry.caseId).toBe(proposal.sourceFingerprint);
      const request = prompt.request as { subject: string; from?: { address: string }; organiser?: { address: string } };
      expect(request.subject, entry.caseId).toBe(source.subject);
      expect((request.from ?? request.organiser)?.address, entry.caseId).toBe(source.address);
      checked += 1;
    }
    expect(checked, "prompts compared with the seed").toBeGreaterThanOrEqual(100);
  });
});
