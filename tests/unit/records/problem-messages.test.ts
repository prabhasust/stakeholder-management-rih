// T022 (F-013 FR-025, FR-034, DEC-F013-06; TS-38, TS-23 web part): each problem type gives one plain-words
// message per context, read (list, record, search) or save (form), as the table in
// specs/013-record-screens-framework/contracts/record-door-conventions.md "The web app side" sets out.
import { describe, expect, it } from "vitest";
import { problemMessage, type ProblemKind } from "../../../apps/web/src/shared/records/problem-messages";
import { problemFromReply } from "../../../apps/web/src/shared/records/records-client";

// The conventions table gives `identity_unavailable` F-004's message. F-009 (CR-F009-01, product owner) changed that
// message: the backend's 503 means it cannot confirm the person's access, not that sign-in is down.
const IDENTITY_UNAVAILABLE = "We can't confirm your access right now. Try again in a few minutes.";

const everyKind: ProblemKind[] = [
  "bad_request",
  "not_signed_in",
  "not_allowed",
  "not_found",
  "conflict",
  "incomplete_settings",
  "throttled",
  "unavailable",
  "outcome_unknown",
  "log_unavailable",
  "identity_unavailable",
  "no_answer",
];

const readMessages: Partial<Record<ProblemKind, string[]>> = {
  bad_request: ["Something in this request could not be used. Try again."],
  not_signed_in: ["We could not confirm your sign-in. Please sign in again."],
  not_allowed: ["You don't have access to this."],
  not_found: ["We can't find that record. It may have been removed, or the address may be wrong."],
  throttled: ["The hub is busy right now. Try again in a minute."],
  unavailable: ["Something went wrong getting these records. Try again."],
  log_unavailable: ["The hub could not record this request, so nothing is shown. Try again later."],
  identity_unavailable: [IDENTITY_UNAVAILABLE],
  no_answer: ["The hub is not available right now. Try again in a few minutes."],
};

const saveMessages: Partial<Record<ProblemKind, string[]>> = {
  not_signed_in: ["We could not confirm your sign-in. Please sign in again.", "Your change was not saved."],
  not_allowed: ["You can't make this change. Nothing was changed."],
  not_found: ["We can't find that record. It may have been removed, or the address may be wrong."],
  conflict: ["Someone changed this first. Nothing was changed."],
  throttled: ["The hub is busy right now. Your change was not saved. Try again in a minute."],
  unavailable: ["The hub could not save this change. Nothing was changed. Try again."],
  outcome_unknown: [
    "The hub could not confirm the change.",
    "Open the record again to see whether it changed before you try again.",
  ],
  log_unavailable: ["The hub could not record this change. Nothing was changed. Try again later."],
  identity_unavailable: [IDENTITY_UNAVAILABLE],
  no_answer: ["The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes."],
};

describe("read context messages (FR-034)", () => {
  for (const [kind, lines] of Object.entries(readMessages)) {
    it(`fr_034 ${kind} reads as the conventions table says`, () => {
      expect(problemMessage(kind as ProblemKind, "read").lines).toEqual(lines);
    });
  }

  it("fr_020 not_found offers the way Home; unavailable offers Try again", () => {
    expect(problemMessage("not_found", "read").action).toBe("go_home");
    expect(problemMessage("unavailable", "read").action).toBe("try_again");
  });
});

describe("save context messages (FR-025, FR-026, FR-034)", () => {
  for (const [kind, lines] of Object.entries(saveMessages)) {
    it(`fr_034 ${kind} reads as the conventions table says`, () => {
      expect(problemMessage(kind as ProblemKind, "save").lines).toEqual(lines);
    });
  }

  it("fr_026 conflict offers Reload", () => {
    expect(problemMessage("conflict", "save").action).toBe("reload");
  });
});

describe("no code, status number or identifier in any message (FR-034, NFR-UX-09)", () => {
  for (const kind of everyKind) {
    for (const context of ["read", "save"] as const) {
      it(`fr_034 ${kind} in ${context} context`, () => {
        const text = problemMessage(kind, context).lines.join(" ");
        expect(text.length).toBeGreaterThan(0);
        expect(text).not.toMatch(/\d/);
        expect(text).not.toMatch(/urn:|_|srih/i);
      });
    }
  }
});

describe("outcome_unknown is known by its type, never its title (TS-38, G3 item 5)", () => {
  function reply(type: string, title: string): Response {
    const body = { type: `urn:srih:problem:${type}`, title, status: 503, requestId: crypto.randomUUID() };
    return new Response(JSON.stringify(body), { status: 503, headers: { "Content-Type": "application/problem+json" } });
  }

  it("fr_025 shows the could-not-confirm words when the test replaces the title with 'Saved'", async () => {
    const problem = await problemFromReply(reply("outcome_unknown", "Saved"));
    const text = problemMessage(problem.kind, "save").lines.join(" ");
    expect(text).toContain("The hub could not confirm the change.");
    expect(text).toContain("Open the record again to see whether it changed before you try again.");
    expect(text).not.toMatch(/saved/i);
  });

  it("fr_025 does not show the could-not-confirm words for another type that carries that title", async () => {
    const problem = await problemFromReply(reply("unavailable", "The hub could not confirm the change."));
    expect(problem.kind).toBe("unavailable");
    expect(problemMessage(problem.kind, "save").lines.join(" ")).not.toContain("could not confirm");
  });

  // "Saved" is the success message (FR-023). "Nothing you saved has been lost" is a different sentence and allowed.
  it("fr_025 no message line for any kind or context is the success message Saved", () => {
    for (const kind of everyKind) {
      for (const context of ["read", "save"] as const) {
        for (const line of problemMessage(kind, context).lines) expect(line).not.toMatch(/^saved\b/i);
      }
    }
  });
});
