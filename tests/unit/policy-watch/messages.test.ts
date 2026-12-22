// F-045 T100 (T-UX-01; NFR-UX-04, NFR-UX-10, FR-015, UI-F045-01 to UI-F045-12): every message the watch shows says what happened and what to do next (or that nothing was changed),
// none contains the word "scope" (FS 9.6), none repeats what a user typed (a receipt number), and every status has a word. The browser half (axe at three sizes, focus, keys)
// is `tests/e2e/policy-watch-a11y.spec.ts`, which needs a started system.
import { describe, expect, it } from "vitest";
import { SETTING_WORDS } from "../../../apps/web/src/features/admin/admin-messages";
import {
  READ_FAILED_WORDS, RECEIPT_CHECK_FAILED_WORDS, RECEIPT_NOT_CHECKED_WORDS, RECEIPT_WORDS, SUBMISSION_WORDS, WATCH_WORDS, WRITE_WORDS,
  alreadyDecidedWords, receiptCheckFailedWords, writeProblemWords,
} from "../../../apps/web/src/features/policy-watch/policy-watch-messages";
import { WATCH_MESSAGES, alreadyDecidedText, receiptOtherConsultationText } from "../../../services/bff/src/policy-watch/messages";

/** A word or phrase that tells the reader what to do now, or that nothing was changed. */
const SAYS_WHAT_NEXT = /\b(ask|try again|check|choose|open|record|go back|you can|nothing (else )?was changed|showing the last status|items appear|instead|lodge)\b/i;
/** A receipt number a user might type (not the example the wrong-form words give). */
const MAYBE_TYPED = "RCPT-ZQ9XK3PL";

const refusals: Array<[string, string]> = [
  ...Object.entries(WATCH_MESSAGES),
  ...Object.entries(WRITE_WORDS),
  ["receipt wrongForm", RECEIPT_WORDS.wrongForm],
  ["receipt notFound", RECEIPT_WORDS.notFound],
  ["receipt notAConsultation", RECEIPT_WORDS.notAConsultation],
  ["receipt otherConsultation", RECEIPT_WORDS.otherConsultation("SIMULATED DATA – Consultation on grid connection")],
  ["receipt otherConsultation, no title", RECEIPT_WORDS.otherConsultation(undefined)],
  ["bff alreadyDecided accepted", alreadyDecidedText("accepted", "S&E Lead")],
  ["bff alreadyDecided rejected", alreadyDecidedText("rejected", "Data Steward")],
  ["web alreadyDecided", alreadyDecidedWords("rejected", "Data Steward")],
  ["bff receiptOtherConsultation", receiptOtherConsultationText("SIMULATED DATA – Consultation on grid connection")],
  ["receipt check failed (each reason)", Object.keys(RECEIPT_CHECK_FAILED_WORDS).map((kind) => receiptCheckFailedWords(kind as keyof typeof RECEIPT_CHECK_FAILED_WORDS)).join(" ")],
  ["receipt not checked", RECEIPT_NOT_CHECKED_WORDS],
  ["read failed", `${READ_FAILED_WORDS.lastRead("18 Dec 2026")} ${READ_FAILED_WORDS.didNotFinish}`],
  ["administrator's source list", SETTING_WORDS.sourceNotApproved],
];

describe("T-UX-01 the words of the watch (nfr_ux_04, nfr_ux_10, fr_015)", () => {
  // The banner's words are fixed by contracts/policy-watch-ui.md section 3 (UI-F045-10): it says when the sources were last read and that the latest read did not finish.
  // It offers no step of its own, because nothing the user can do changes it: the next read is the hub's.
  const FIXED_BY_THE_CONTRACT = ["read failed"];

  it.each(refusals)("fr_015 %s: says what happened and what next, and is not the word scope", (name, words) => {
    expect(words.length).toBeGreaterThan(20);
    expect(words).not.toMatch(/\bscope\b/i);
    if (!FIXED_BY_THE_CONTRACT.includes(name)) expect(words).toMatch(SAYS_WHAT_NEXT);
  });

  it("fr_015 no word of the screens holds the word scope", () => {
    for (const words of [...Object.values(WATCH_WORDS), ...Object.values(SUBMISSION_WORDS)]) expect(words).not.toMatch(/\bscope\b/i);
  });

  it("nfr_ux_04 each submission state is a word that names the state, never colour alone", () => {
    expect(Object.values(SUBMISSION_WORDS)).toEqual(["Submission: Received", "Submission: Under review", "Submission: Closed"]);
    expect(WATCH_WORDS.statusOpen).toBe("Open");
    expect(WATCH_WORDS.statusClosed).toBe("Closed");
  });

  it("fr_015 the words for a refused change never repeat what the user typed, whatever the receipt number", () => {
    for (const problem of [
      { status: 400, field: "receiptId" }, { status: 409, reason: "receipt_not_found" }, { status: 409, reason: "receipt_other_consultation" }, { status: 403 }, { status: 503 },
    ] as const) expect(writeProblemWords(problem as never)).not.toContain(MAYBE_TYPED);
  });
});
