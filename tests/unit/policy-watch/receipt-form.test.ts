// F-045 T022 (T-RCP-FORM; FR-010, NFR-DAT-01): a receipt id is `RCPT-` plus exactly 8 capital letters or digits. Anything else is refused
// before any other work, and the refusal text never holds what the caller typed.
import { describe, expect, it } from "vitest";
import { checkedReceiptId } from "../../../services/bff/src/policy-watch/receipt-form";
import { WATCH_MESSAGES } from "../../../services/bff/src/policy-watch/messages";

describe("T-RCP-FORM the receipt id form (fr_010)", () => {
  it.each(["RCPT-1A2B3C4D", "RCPT-ABCDEFGH", "RCPT-12345678", "RCPT-A1B2C3D4"])("fr_010 accepts %s", (input) => {
    expect(checkedReceiptId(input)).toEqual({ ok: true, receiptId: input });
  });

  it.each([
    ["empty", ""],
    ["a cast name", "Alex Example"],
    ["a title", "SIMULATED DATA – Consultation on a network code"],
    ["an issue reference", "ISS-0042"],
    ["RCPT- with 7 characters", "RCPT-9Z8Y7X6"],
    ["RCPT- with 9 characters", "RCPT-9Z8Y7X6WV"],
    ["one lower-case letter", "RCPT-9Z8Y7x6W"],
    ["no dash", "RCPT1A2B3C4D"],
    ["a lower-case prefix", "rcpt-1A2B3C4D"],
    // Not the sentence's own example, so "does not hold the input" cannot trip on the example's letters.
    ["leading space", " RCPT-9Z8Y7X6W"],
    ["trailing space", "RCPT-9Z8Y7X6W "],
    ["a trailing line break", "RCPT-9Z8Y7X6W\n"],
    ["a symbol", "RCPT-1A2B3C4!"],
  ])("fr_010 refuses %s, and the refusal text does not hold the input", (_name, input) => {
    const checked = checkedReceiptId(input);
    expect(checked).toEqual({ ok: false, message: WATCH_MESSAGES.receiptWrongForm });
    if (input.trim() !== "") expect((checked as { message: string }).message).not.toContain(input.trim());
  });

  it.each([undefined, null, 12345678, { receiptId: "RCPT-1A2B3C4D" }, ["RCPT-1A2B3C4D"], true])("fr_010 refuses a value that is not text: %j", (input) => {
    expect(checkedReceiptId(input)).toEqual({ ok: false, message: WATCH_MESSAGES.receiptWrongForm });
  });

  it("nfr_dat_01 the refusal text is a fixed sentence: it gives the form and an example, and says nothing of the input", () => {
    expect(WATCH_MESSAGES.receiptWrongForm).toContain("RCPT-");
    expect(WATCH_MESSAGES.receiptWrongForm).not.toMatch(/scope/i);
  });
});
