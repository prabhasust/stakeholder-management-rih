// T009 (FR-002, FR-015, FR-026; TS T-FIT-01): the proposal state fits its 8,000-character column in the worst case,
// the caps of DEC-F020-05 hold, and the state, value, view and outcome names are the lists of data-model.md section 1.
// The lists are read out of data-model.md itself, so the code cannot drift from the document a person approved.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AI_CAPTURE_FIELDS, AI_PROPOSAL_STATES, LOG_ACTIONS, PROPOSAL_VIEW_STATES, VALUE_STATES, F020_AI_OUTCOMES } from "../../services/bff/src/capture/ai/proposal-types";
import type { AiProposalState } from "../../services/bff/src/capture/ai/proposal-types";
import { AI_PROPOSAL_COLUMN_LIMIT, MOST_BODY_SENT, MOST_NAME_LENGTH, MOST_NOT_KNOWN_NAMES, MOST_ROWS, MOST_SUMMARY, PROPOSAL_CAPS } from "../../services/bff/src/capture/ai/proposal-limits";

const DATA_MODEL = readFileSync("specs/020-ai-capture-inbound/data-model.md", "utf8");

/** The first column of the table under one heading of data-model.md, with the backticks removed. */
function firstColumnUnder(heading: string): string[] {
  const start = DATA_MODEL.indexOf(heading);
  expect(start, `heading ${heading} is in data-model.md`).toBeGreaterThanOrEqual(0);
  const rest = DATA_MODEL.slice(start + heading.length);
  const end = rest.search(/\n#{2,3} /);
  const section = end === -1 ? rest : rest.slice(0, end);
  const lines = section.split("\n");
  const afterHeader = lines.slice(lines.findIndex((line) => line.startsWith("|---")) + 1); // rows below the first table's header
  return afterHeader
    .filter((line) => line.startsWith("| `"))
    .map((line) => line.split("|")[1].trim().replace(/`/g, ""));
}

const uuid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("T009 the proposal state fits the column in the worst case (T-FIT-01)", () => {
  it("confirming: 52 outcomes, the person id on every row that can carry one, and 5 commitments with 200-character titles that grow when escaped", () => {
    // A quote is one character in the string and two as written (\"), so 100 quotes are a 200-character title as written.
    const title = '"'.repeat(100);
    // Only a `people` row or a `roles` row is about a person, so at most 10 + 25 rows carry `person` (data-model 1.1, 5.1).
    // The plan's text measured 52 rows all with a person id at 95 characters each; written out, each such row takes 115,
    // which would be 8,267 in all. That case cannot occur, and the reachable worst case below is the one that must fit.
    const rowsAboutAPerson = PROPOSAL_CAPS.people + PROPOSAL_CAPS.roles;
    const state: AiProposalState = {
      state: "confirming",
      requestId: uuid(1),
      interactionId: uuid(2),
      outcomes: Array.from({ length: MOST_ROWS }, (_, row) => ({
        row: uuid(100 + row),
        action: "rejected" as const,
        ...(row < rowsAboutAPerson ? { person: uuid(200 + row) } : {}),
      })),
      commitments: Array.from({ length: PROPOSAL_CAPS.deadlines }, (_, n) => ({
        row: uuid(300 + n), commitment: uuid(400 + n), title, madeBy: "stakeholder" as const, owner: uuid(500 + n), dueDate: "2027-12-31", status: "in-progress" as const,
      })),
    };
    expect(JSON.stringify(state).length).toBeLessThanOrEqual(AI_PROPOSAL_COLUMN_LIMIT);
  });

  it("stored: 10 not-known names of 80 characters take at most 970", () => {
    const state: AiProposalState = {
      state: "stored",
      requestId: uuid(1),
      storedOn: "2026-12-10T01:23:45.678Z",
      rowCount: MOST_ROWS,
      notKnownNames: Array.from({ length: MOST_NOT_KNOWN_NAMES }, () => "n".repeat(MOST_NAME_LENGTH)),
    };
    expect(JSON.stringify(state).length).toBeLessThanOrEqual(970);
  });

  it("requested takes at most 120", () => {
    const state: AiProposalState = { state: "requested", requestId: uuid(1), requestedOn: "2026-12-10T01:23:45.678Z" };
    expect(JSON.stringify(state).length).toBeLessThanOrEqual(120);
  });
});

describe("T009 the caps of DEC-F020-05 (data-model 5.1)", () => {
  it("hold the numbers of the table", () => {
    expect(PROPOSAL_CAPS).toEqual({ topics: 5, people: 10, organisations: 5, roles: 25, deadlines: 5 });
    expect(MOST_ROWS).toBe(52);
    expect(MOST_SUMMARY).toBe(4000);
    expect(MOST_BODY_SENT).toBe(32000);
    expect(MOST_NOT_KNOWN_NAMES).toBe(10);
    expect(MOST_NAME_LENGTH).toBe(80);
  });

  it("add up: one summary, one sentiment and the capped lists make the 52 rows at most", () => {
    const most = 1 + 1 + PROPOSAL_CAPS.topics + PROPOSAL_CAPS.people + PROPOSAL_CAPS.organisations + PROPOSAL_CAPS.roles + PROPOSAL_CAPS.deadlines;
    expect(most).toBe(MOST_ROWS);
  });
});

describe("T009 the names equal the lists of data-model.md section 1", () => {
  it("1.1 the AI-enabled capture fields", () => {
    const listed = firstColumnUnder("### 1.1 AI-enabled capture fields (the `field` of a log row)");
    expect(listed.length).toBeGreaterThan(0);
    expect([...AI_CAPTURE_FIELDS]).toEqual(listed);
  });

  it("1.2 the value states, and the log actions are F-005's three outcomes", () => {
    const listed = firstColumnUnder("### 1.2 Value states (browser and confirm request) and log actions");
    expect(listed.length).toBeGreaterThan(0);
    expect([...VALUE_STATES]).toEqual(listed);
    expect([...LOG_ACTIONS]).toEqual(["accepted", "edited", "rejected"]);
  });

  it("1.3 the proposal view states", () => {
    const listed = firstColumnUnder("### 1.3 Proposal view states (`proposalState`, BFF reply)");
    expect(listed.length).toBeGreaterThan(0);
    expect([...PROPOSAL_VIEW_STATES]).toEqual(listed);
  });

  it("1.4 the ten AI query entry outcomes (five of F-019 reused, five added by CR-F020-02)", () => {
    const listed = firstColumnUnder("### 1.4 AI query entry outcomes (`aiOutcome`, F-008 event and F-006 access log)");
    expect(listed).toHaveLength(10);
    expect([...F020_AI_OUTCOMES]).toEqual(listed);
  });

  it("2.1 the three states of the stored proposal", () => {
    expect([...AI_PROPOSAL_STATES]).toEqual(["requested", "stored", "confirming"]);
  });
});
