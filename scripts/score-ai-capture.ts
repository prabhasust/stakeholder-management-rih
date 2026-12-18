// F-020 T019 (FR-039, FR-036, SYN section 10.3, NFR-INT-11): scores the proposals the hub showed against the AI capture
// answer key, on the six measures of SYN section 10.3. It reads the key as a test may (SYN-KEY-06); no product module does.
//
//   npm run score:ai-capture -- [--shown <file>] [--key <file>] [--presented-as ai-quality]
//
// The shown file is `{ "source": "mock" | "assistant", "proposals": [{ "caseId", "hubUserId", "rows": [{ "field", "value" }] }] }`:
// what the hub showed each user, written by the run of T087. A score made over a mock is labelled "simulated: proves the
// scoring only" and may never be presented as the quality of the AI. The run counts its cases and fails at 0.
import { readFileSync } from "node:fs";

const KEY_PATH = "data/synthetic/answer-key/ai-capture-answer-key.json";
// ASSUMPTION: the hub run of T087 writes the proposals it showed here; until then the default run finds no file and fails.
const SHOWN_PATH = "data/synthetic/generated/ai-capture-shown.json";

interface Row { field: string; value: string }
interface KeyCase {
  caseId: string;
  groundTruth: {
    people: string[]; organisations: string[]; rolePerPerson: Array<{ personId: string; roleId: string }>; topics: string[];
    sentiment: string; commitments: Array<{ title: string; strength: "hard" | "soft" }>; nonStakeholder?: boolean;
  };
  perUser: Array<{ hubUserId: string; expectedProposal: Row[] }>;
}
interface Shown { source: "mock" | "assistant"; proposals: Array<{ caseId: string; hubUserId: string; rows: Row[] }> }

/** The tallies of one measure: what the truth holds, and how much of it the hub showed. */
interface Tally { found: number; expected: number }
const emptyTally = (): Tally => ({ found: 0, expected: 0 });
const add = (tally: Tally, expected: number, found: number): void => { tally.expected += expected; tally.found += found; };

const valuesOf = (rows: Row[], field: string): string[] => rows.filter((row) => row.field === field).map((row) => row.value);
const draftTitle = (value: string): string | undefined => { try { return (JSON.parse(value) as { title?: string }).title; } catch { return undefined; } };
const roleKey = (value: string): string | undefined => { try { const { person, role } = JSON.parse(value) as { person: string; role: string }; return `${person}/${role}`; } catch { return undefined; } };

interface Measures {
  peopleAndOrganisations: Tally; role: Tally; hard: Tally; soft: Tally; sentiment: Tally; mixed: Tally; topics: Tally; ignored: Tally;
}

/**
 * Scores one user's view of one case. ASSUMPTION: a person, organisation, role or topic counts against the hub only when the
 * key's expected proposal for this user holds a row for that person or topic, so a person the user may not open (PC-01) or one
 * already matched by work email is not a miss. Commitments, sentiment and non-stakeholder mail are counted from the truth.
 */
function scoreView(measures: Measures, entry: KeyCase, expectedRows: Row[], shownRows: Row[]): void {
  const truth = entry.groundTruth;
  const shown = (field: string) => new Set(valuesOf(shownRows, field));
  const expectedPeople = new Set(valuesOf(expectedRows, "people"));
  const expectedOrganisations = new Set(valuesOf(expectedRows, "organisations"));
  const countIn = (wanted: readonly string[], expected: ReadonlySet<string>, got: ReadonlySet<string>) => {
    const counted = wanted.filter((id) => expected.has(id));
    add(measures.peopleAndOrganisations, counted.length, counted.filter((id) => got.has(id)).length);
  };
  countIn(truth.people, expectedPeople, shown("people"));
  countIn(truth.organisations, expectedOrganisations, shown("organisations"));

  const expectedRolePeople = new Set([...expectedPeople, ...valuesOf(expectedRows, "roles").map((value) => roleKey(value)?.split("/")[0] ?? "")]);
  const shownRoles = new Set(valuesOf(shownRows, "roles").map((value) => roleKey(value)));
  const roles = truth.rolePerPerson.filter(({ personId }) => expectedRolePeople.has(personId));
  add(measures.role, roles.length, roles.filter(({ personId, roleId }) => shownRoles.has(`${personId}/${roleId}`)).length);

  const shownTitles = new Set(valuesOf(shownRows, "deadlines").map(draftTitle));
  for (const strength of ["hard", "soft"] as const) {
    const commitments = truth.commitments.filter((commitment) => commitment.strength === strength);
    add(measures[strength], commitments.length, commitments.filter((commitment) => shownTitles.has(commitment.title)).length);
  }

  // Sentiment is scored for a user who may read it: the key's expected rows hold one only with the column profile (PC-09).
  if (valuesOf(expectedRows, "sentiment").length > 0) {
    const target = truth.sentiment === "mixed" ? measures.mixed : measures.sentiment;
    add(target, 1, shown("sentiment").has(truth.sentiment) ? 1 : 0);
  }
  add(measures.topics, truth.topics.length, truth.topics.filter((id) => shown("topics").has(id)).length);
  if (truth.nonStakeholder) add(measures.ignored, 1, shownRows.length === 0 ? 1 : 0);
}

const percent = (tally: Tally): number => (tally.expected === 0 ? Number.NaN : (100 * tally.found) / tally.expected);

interface Line { label: string; tally: Tally; target: number }

/** One line of the report: what was scored, how much, the target, and whether it is met. */
function reportLine({ label, tally, target }: Line): { text: string; counted: boolean } {
  if (tally.expected === 0) return { text: `${label}: not scored, no case (target ${target}%)`, counted: false };
  const score = percent(tally);
  const flag = score >= target ? "meets target" : "BELOW TARGET";
  return { text: `${label}: ${score.toFixed(1)}% (${tally.found} of ${tally.expected}), target ${target}% - ${flag}`, counted: true };
}

function argumentOf(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function readJson<T>(path: string): T | undefined {
  try { return JSON.parse(readFileSync(path, "utf8")) as T; } catch { return undefined; }
}

function scoreAll(key: { cases: KeyCase[] }, shown: Shown): { measures: Measures; cases: number } {
  const measures: Measures = {
    peopleAndOrganisations: emptyTally(), role: emptyTally(), hard: emptyTally(), soft: emptyTally(), sentiment: emptyTally(), mixed: emptyTally(), topics: emptyTally(), ignored: emptyTally(),
  };
  let cases = 0;
  for (const entry of key.cases.filter((candidate) => candidate.perUser.some((user) => user.expectedProposal.length > 0) || candidate.groundTruth.nonStakeholder)) {
    for (const user of entry.perUser) {
      const view = shown.proposals.find((proposal) => proposal.caseId === entry.caseId && proposal.hubUserId === user.hubUserId);
      if (!view) continue;
      scoreView(measures, entry, user.expectedProposal, view.rows);
      cases += 1;
    }
  }
  return { measures, cases };
}

function main(args: string[]): number {
  const shown = readJson<Shown>(argumentOf(args, "--shown") ?? SHOWN_PATH);
  const key = readJson<{ cases: KeyCase[] }>(argumentOf(args, "--key") ?? KEY_PATH);
  if (!shown || !key) {
    console.log(`cases scored: 0 - the proposals the hub showed or the key could not be read; nothing is guessed`);
    return 1;
  }
  const source = shown.source;
  if (argumentOf(args, "--presented-as") === "ai-quality" && source === "mock") {
    console.log("refused: this score was made over a mock, so it proves the scoring only and is not the quality of the AI");
    return 1;
  }
  const { measures, cases } = scoreAll(key, shown);
  console.log(`[Proposed] AI capture scoring (FR-039; targets are proposals until a person adopts them)`);
  if (source === "mock") console.log("simulated: proves the scoring only");
  console.log(`cases scored: ${cases}`);
  if (cases === 0) return 1;
  const lines: Line[] = [
    { label: "People and organisations found", tally: measures.peopleAndOrganisations, target: 95 },
    { label: "Role right for the person", tally: measures.role, target: 80 },
    { label: "Hard commitments found", tally: measures.hard, target: 85 },
    { label: "Soft commitments found", tally: measures.soft, target: 60 },
    { label: "Sentiment right (not mixed)", tally: measures.sentiment, target: 80 },
    { label: "Topics right", tally: measures.topics, target: 90 },
    { label: "Non-stakeholder mail ignored", tally: measures.ignored, target: 98 },
  ].map((line) => ({ ...line }));
  const printed = lines.map(reportLine);
  for (const { text } of printed) console.log(text);
  console.log(reportLine({ label: "Sentiment on mixed-tone cases (reported apart, no target)", tally: measures.mixed, target: 0 }).text);
  // A measure with no case cannot be computed: the run fails rather than report a gap as a pass.
  return printed.every((line) => line.counted) ? 0 : 1;
}

process.exit(main(process.argv.slice(2)));
