// F-022 T033 (FR-025, FR-036, NFR-UX-10; T-WORDS-01): the one list of screen messages (UI-05). The expected words are read
// from the table in contracts/issues-positions-ui.md, so a message that drifts from the contract fails here.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ISSUE_WORDS, LIBRARY_WORDS, NOT_LINKED_WORDS, REFUSAL_WORDS, STATE_OF_PLAY_HINT, libraryProblemMessage, notLinkedWords,
} from "../../apps/web/src/features/message-library/library-messages";
import { formatDate } from "../../apps/web/src/shared/format/date-time";

const UI_CONTRACT = "specs/022-issues-positions-and-message/contracts/issues-positions-ui.md";

/** The rows of the UI-05 table: the case cell and the quoted words in the message cell. */
function contractRows(): Array<{ cases: string; words: string[] }> {
  const text = readFileSync(UI_CONTRACT, "utf8");
  const section = text.slice(text.indexOf("## UI-05"), text.indexOf("## UI-06"));
  return section.split("\n").filter((line) => line.startsWith("| ") && !line.startsWith("| Case") && !line.startsWith("|---"))
    .map((line) => {
      const [, cases, message] = line.split("|").map((cell) => cell.trim());
      return { cases, words: [...message.matchAll(/"([^"]+)"/g)].map((match) => match[1]) };
    });
}

const everyMessage = (): string[] => [
  ...Object.values(REFUSAL_WORDS), ...Object.values(LIBRARY_WORDS), ...Object.values(ISSUE_WORDS), ...Object.values(NOT_LINKED_WORDS), STATE_OF_PLAY_HINT,
];

describe("T033 the message list says what the contract says (UI-05)", () => {
  it("every quoted message of UI-05 is in the list, word for word", () => {
    const rows = contractRows();
    expect(rows.length).toBeGreaterThan(15);
    const known = everyMessage();
    const missing = rows.flatMap((row) => row.words.filter((words) => !known.includes(words) && !words.includes("<Field>") && !/^F-013/.test(words)));
    expect(missing).toEqual([]);
  });

  it("each refusal reason of UI-05 gives its own words, and an unknown reason gives the general words", () => {
    const reasons = ["own_draft", "not_named_approver", "approver_not_eligible", "approver_is_self", "approver_still_eligible", "content_changed",
      "stale_submission", "version_open", "version_in_review", "version_locked", "not_retirable", "retired", "role_side_mismatch", "new_version_needed", "change_in_progress"];
    for (const reason of reasons) expect(libraryProblemMessage({ kind: "refused", reason }).lines.join(" "), reason).toBe(REFUSAL_WORDS[reason]);
    expect(libraryProblemMessage({ kind: "refused", reason: "something_new" }).lines.join(" ")).toBe(LIBRARY_WORDS.refusedGeneral);
  });

  it("a blocked change says only the one sentence, and adds the discard offer only when the reply says it is possible", () => {
    expect(libraryProblemMessage({ kind: "refused", reason: "change_in_progress" }).lines).toEqual(["This position has a change in progress. Ask the position owner."]);
    expect(libraryProblemMessage({ kind: "refused", reason: "change_in_progress", discardPossible: true }).lines)
      .toEqual(["This position has a change in progress. Ask the position owner.", "This change in progress can be set aside."]);
  });

  it("a conflict says nothing was changed and offers Reload; a missing role names the role", () => {
    expect(libraryProblemMessage({ kind: "conflict" })).toEqual({ lines: ["Someone changed this first. Nothing was changed."], action: "reload" });
    expect(libraryProblemMessage({ kind: "bad_request", field: "role" }).lines).toEqual(["Choose the role this person plays."]);
    expect(libraryProblemMessage({ kind: "bad_request", field: "comment" }).lines).toEqual(["Add a comment so the authors know what to change."]);
  });

  it("a person link that did not save says what happened and what to do, by what the user may do", () => {
    expect(notLinkedWords(true)).toBe("The issue was saved, but these people were not linked. Try again.");
    expect(notLinkedWords(false)).toBe("The issue was saved, but these people were not linked. Ask someone who can change this issue to link them.");
  });

  it("the state of play field carries its hint, and the word scope is in no message", () => {
    expect(STATE_OF_PLAY_HINT).toBe("Where the issue stands, not views about a person.");
    for (const words of everyMessage()) expect(words, words).not.toMatch(/\bscope\b/i);
  });

  it("dates read like 27 Nov 2026", () => {
    expect(formatDate("2026-11-27")).toBe("27 Nov 2026");
  });
});
