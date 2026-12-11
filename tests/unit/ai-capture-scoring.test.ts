// F-020 T018 (TS T-SCORE-01; FR-039, SYN-KEY-06, NFR-INT-11): the scoring run reports the six measures of SYN section 10.3
// with their targets, says they are proposed and simulated, counts its cases and fails at 0, and refuses to present a
// mock's score as the quality of the AI. Written before scripts/score-ai-capture.ts (T019): it fails until then.
// The test of the real flow, over the proposals the hub showed, stays red until T087 (the door that shows them) - see
// the last describe block. Every line of the run is read from its output, so the words here are the words of the script.
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { aiKey, type AiKeyCase } from "../support/ai-capture-pack";

const MEASURES = ["people and organisations", "role", "hard commitments", "soft commitments", "sentiment", "topics", "non-stakeholder mail ignored"];
const SHOWN_DEFAULT = "data/synthetic/generated/ai-capture-shown.json";

interface Shown { source: string; proposals: Array<{ caseId: string; hubUserId: string; rows: Array<{ field: string; value: string }> }> }

/** What a hub that shows exactly what the key expects would give: every case, every user, the key's own rows. */
function perfectShown(source: string): Shown {
  const proposals = aiKey().cases.flatMap((entry: AiKeyCase) => entry.perUser.map((user) => ({ caseId: entry.caseId, hubUserId: user.hubUserId, rows: user.expectedProposal })));
  return { source, proposals };
}

function writeShown(shown: Shown): string {
  const path = join(mkdtempSync(join(tmpdir(), "ai-capture-scoring-")), "shown.json");
  writeFileSync(path, JSON.stringify(shown));
  return path;
}

function run(args: string[]) {
  const result = spawnSync("npm", ["run", "--silent", "score:ai-capture", "--", ...args], { encoding: "utf8" });
  return { code: result.status, out: `${result.stdout}${result.stderr}` };
}

describe("T-SCORE-01 the scoring run reports the six measures, labelled, over counted cases", () => {
  it("fr_039 each of the six measures is on its own line with its target", () => {
    const { code, out } = run(["--shown", writeShown(perfectShown("mock"))]);
    expect(code, out).toBe(0);
    for (const measure of MEASURES) expect(out.toLowerCase(), measure).toContain(measure);
    for (const target of ["95%", "80%", "85%", "60%", "90%", "98%"]) expect(out, target).toContain(`target ${target}`);
    expect(out, "mixed-tone cases are reported apart").toMatch(/mixed/i);
  });

  it("fr_039 the report is labelled [Proposed] and 'simulated: proves the scoring only'", () => {
    const { out } = run(["--shown", writeShown(perfectShown("mock"))]);
    expect(out).toContain("[Proposed]");
    expect(out).toContain("simulated: proves the scoring only");
  });

  it("fr_039 the run counts its cases, and a run with no case fails", () => {
    const counted = run(["--shown", writeShown(perfectShown("mock"))]);
    expect(counted.out).toMatch(/cases scored: (\d+)/);
    expect(Number(/cases scored: (\d+)/.exec(counted.out)?.[1])).toBeGreaterThanOrEqual(100);
    const empty = run(["--shown", writeShown({ source: "mock", proposals: [] })]);
    expect(empty.code, empty.out).not.toBe(0);
    expect(empty.out).toMatch(/cases scored: 0/);
  });

  it("fr_039 a score a mock gave is never presented as the quality of the AI", () => {
    const refused = run(["--shown", writeShown(perfectShown("mock")), "--presented-as", "ai-quality"]);
    expect(refused.code, refused.out).not.toBe(0);
    expect(refused.out).toMatch(/mock/i);
    const real = run(["--shown", writeShown(perfectShown("assistant")), "--presented-as", "ai-quality"]);
    expect(real.code, real.out).toBe(0);
    expect(real.out, "a real assistant's score is not labelled as proving the scoring only").not.toContain("simulated: proves the scoring only");
  });

  it("fr_039 a measure a run cannot compute fails the run, and a score below its target is flagged", () => {
    // No role row at all: the role measure is far below 80% and says so.
    const withoutRoles = perfectShown("mock");
    withoutRoles.proposals = withoutRoles.proposals.map((proposal) => ({ ...proposal, rows: proposal.rows.filter((row) => row.field !== "roles") }));
    const below = run(["--shown", writeShown(withoutRoles)]);
    expect(below.out).toMatch(/role[^\n]*BELOW TARGET/i);
    // A source the run was not given is not guessed: an unreadable file fails.
    const unreadable = run(["--shown", join(tmpdir(), "no-such-shown-file.json")]);
    expect(unreadable.code, unreadable.out).not.toBe(0);
  });
});

describe("T-SCORE-01 the real flow: `npm run score:ai-capture` over the proposals the hub showed (green only at T087)", () => {
  it("fr_039 the run reads the proposals the hub showed and scores every case with a source", () => {
    const { code, out } = run([]);
    expect(code, `${SHOWN_DEFAULT} is written by the hub run of T087: ${out.slice(0, 200)}`).toBe(0);
    expect(Number(/cases scored: (\d+)/.exec(out)?.[1])).toBeGreaterThanOrEqual(100);
  });
});
