// F-050 T012 (FR-052; SYN-SEED-01, SYN-PRN-07; SIM-PRN-08): the style-guide sample. The synthetic records the style guide
// page shows, made from the same layout as the pack's records, marked simulated and carrying the pack version. It holds
// no answer-key value: no case id, no seeded user, no test name. Two builds from one configuration give the same bytes
// because nothing here reads a clock, a random number or the machine.
import { readFileSync } from "node:fs";
import { fullNameOf, type DesignSystemLayout } from "./design-system-items";
import type { DirectoryAccount } from "./design-system-answer-key";
import { hubDaysBeforeT } from "./hub-records";

type Trust = {
  sensitivity: string; whoCanSee: string; source: string; checked: string; unverified: boolean; aiSuggestedFields: string[];
};

export interface StyleGuideSample {
  packVersion: string;
  simulated: true;
  referenceDate: string;
  people: Array<Record<string, unknown>>;
  organisations: Array<Record<string, unknown>>;
  workRecords: Array<Record<string, unknown>>;
  feed: Array<Record<string, unknown>>;
  conversations: Array<Record<string, unknown>>;
  tiles: Array<Record<string, unknown>>;
  series: Array<Record<string, unknown>>;
  chips: Array<Record<string, unknown>>;
  buildStates: Array<Record<string, unknown>>;
}

const SIMULATED_PROFILE_PATH = "tests/fixtures/environment-profiles/simulated.json";
const FALLBACK_PHRASE = "Only people with access to these records can see this.";
const sampleId = (prefix: string, number: number) => `SG-${prefix}-${String(number).padStart(3, "0")}`;

export function createStyleGuideSample(inputs: { packVersion: string; layout: DesignSystemLayout; hubAccounts: readonly DirectoryAccount[] }): StyleGuideSample {
  const { layout } = inputs;
  const { plan } = layout;
  const profile = JSON.parse(readFileSync(SIMULATED_PROFILE_PATH, "utf8")) as { trustStrip: { whoCanSee: Array<{ ringFence: string; sensitivity: string; phrase: { value: string } }> } };
  const phraseOf = (scope: string, sensitivity: string) => profile.trustStrip.whoCanSee.find((row) => row.ringFence === scope && row.sensitivity === sensitivity)?.phrase.value ?? FALLBACK_PHRASE;
  const trustOf = (held: { scope: string; sensitivity: string }, extra: Partial<Trust> = {}): Trust => ({
    sensitivity: held.sensitivity, whoCanSee: phraseOf(held.scope, held.sensitivity), source: "hub", checked: "entered", unverified: false, aiSuggestedFields: [], ...extra,
  });
  const unitHeld = { scope: layout.unit.placement.scope, sensitivity: layout.unit.placement.sensitivity };

  // Organisations: the one the people sit in, then the hidden-level pair.
  const topId = sampleId("ORG", 1);
  const hiddenId = sampleId("ORG", 2);
  const hiddenUnitId = sampleId("UNT", 2);

  const personId = (caseId: string) => sampleId("PER", [...layout.people, layout.unverified].findIndex((person) => person.caseId === caseId) + 1);
  const peopleRows = [...layout.people, layout.unverified].map((person) => ({
    id: personId(person.caseId), name: person.name, positionTitle: person.positionTitle, organisation: topId, status: "active",
    trust: trustOf(unitHeld, person.verified ? {} : { checked: "not-checked", unverified: true }), maskedFields: [] as string[],
  }));
  // An internal person from the directory: the account's own name, the "from the directory" source, no check by a person.
  const account = inputs.hubAccounts[0];
  const internalId = sampleId("PER", peopleRows.length + 1);
  if (account) {
    peopleRows.push({
      id: internalId, name: fullNameOf(account.givenName, account.surname), positionTitle: "Hub user", organisation: topId, status: "active",
      trust: trustOf({ scope: "hub-wide", sensitivity: "general" }, { source: "directory", checked: "not-checked" }), maskedFields: [],
    });
  }

  const organisations = [
    { id: topId, name: layout.unit.referenceName, trust: trustOf(unitHeld), units: [] },
    {
      id: hiddenId, name: layout.hidden.parent.name, trust: trustOf(layout.hidden.parent),
      units: [{ id: hiddenUnitId, name: layout.hidden.child.name, parent: hiddenId }],
    },
  ];

  const workRecords = [
    ...layout.commitments.map((commitment, index) => ({
      id: sampleId("WRK", index + 1), table: "commitment", title: commitment.title, status: commitment.status, dueDate: commitment.dueDate,
      boardColumn: commitment.boardColumn, trust: trustOf(commitment),
    })),
    ...layout.risks.map((risk, index) => ({
      id: sampleId("WRK", layout.commitments.length + index + 1), table: "risk", title: risk.title, status: "open",
      likelihood: risk.likelihood, consequence: risk.consequence, trust: trustOf(risk),
    })),
  ];

  // The feed: the interaction with three people in three roles, the system entries, the four captures and the masked record.
  const author = personId(plan.names[0].caseId);
  const feed = [
    {
      id: sampleId("FED", 1), author, type: "meeting", occurredAt: hubDaysBeforeT(plan.multiPersonInteraction.daysBeforeT), summary: layout.multi.subject,
      people: layout.multi.linkRoles.map((entry) => ({ person: personId(entry.person), role: entry.roleName })), trust: trustOf(layout.multi), maskedFields: [] as string[],
    },
    ...plan.multiPersonInteraction.systemEntries.map((entry, index) => ({
      id: sampleId("FED", 2 + index), author: "System", type: entry.type, occurredAt: hubDaysBeforeT(entry.daysBeforeT), summary: entry.summary,
      trust: trustOf(layout.multi),
    })),
    ...layout.captured.map((capture, index) => ({
      id: sampleId("FED", 10 + index), author, type: capture.source, occurredAt: hubDaysBeforeT(capture.daysBeforeT), summary: capture.subject,
      trust: trustOf(capture, capture.checked === "ai-suggested"
        ? { source: capture.source, checked: "ai-suggested", aiSuggestedFields: ["Summary"] }
        : { source: capture.source, checked: "confirmed" }),
    })),
    {
      id: sampleId("FED", 20), author, type: "note", occurredAt: hubDaysBeforeT(plan.masked.daysBeforeT), summary: layout.masked.subject,
      trust: trustOf(layout.masked), maskedFields: [plan.masked.maskedField],
    },
  ];

  const conversations = plan.conversations.rows.map((row, index) => ({
    id: sampleId("CNV", index + 1), with: personId(row.with), preview: row.previewFieldHidden ? "Hidden" : row.preview,
    occurredAt: hubDaysBeforeT(row.daysBeforeT), unread: row.unread,
  }));

  // Tiles and series, worked out from the same layout the answer key uses.
  const tilePerson = personId(plan.tiles.person);
  const overdue = layout.commitments.filter((commitment) => commitment.boardColumn === "Overdue").length;
  const open = layout.commitments.filter((commitment) => commitment.boardColumn === "Open" || commitment.boardColumn === "In progress").length;
  const thisQuarter = plan.trend.months.filter((month) => month.period >= plan.tiles.quarterStart).reduce((total, month) => total + month.count, 0);
  const tiles = [
    { record: tilePerson, label: "Open commitments", number: open },
    { record: tilePerson, label: "Overdue", number: overdue, status: "overdue" },
    { record: tilePerson, label: "Interactions this quarter", number: thisQuarter },
    { record: tilePerson, label: "Issues", number: 0 },
  ];
  const series = [{ record: personId(plan.trend.person), label: plan.trend.label, points: plan.trend.months }];

  const chipPerson = personId(plan.chips.person);
  const chips = [
    ...plan.chips.topics.map((name) => ({ record: chipPerson, kind: "topic", name })),
    { record: chipPerson, kind: "role", name: "Policy setter", count: plan.trend.months.reduce((total, month) => total + month.count, 0), lastDate: plan.referenceDate },
  ];

  // The eight build states (each feature merged alone, then not merged while the rest are), as the answer key lists them.
  const features = plan.buildStates.features;
  const buildStates = features.flatMap((feature) => [
    { label: `${feature} merged, the others not`, ...Object.fromEntries(features.map((other) => [other, other === feature ? "merged" : "not-merged"])) },
    { label: `${feature} not merged, the others merged`, ...Object.fromEntries(features.map((other) => [other, other === feature ? "not-merged" : "merged"])) },
  ]);

  return {
    packVersion: inputs.packVersion, simulated: true, referenceDate: plan.referenceDate,
    people: peopleRows, organisations, workRecords, feed, conversations, tiles, series, chips, buildStates,
  };
}
