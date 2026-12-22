// @vitest-environment jsdom
// F-045 T079 (FR-010, FR-015, NFR-UX-10, US3-1): the submission parts of W1 and W2 and the receipt dialog (W4, `watch-receipt-dialog`).
//   - A submission shows as "Submission: Received", "Submission: Under review" or "Submission: Closed", each with an icon and a word, beside the consultation's
//     own Open or Closed, never in place of it.
//   - A receipt that could not be checked now says so in words (UI-F045-11) and keeps the last status; a fresh status that was not saved says so (UI-F045-12).
//   - The dialog refuses nothing itself: the hub does. It shows the fixed words for a wrong form (UI-F045-05), an unknown receipt (UI-F045-06), another
//     consultation (UI-F045-07) and a portal that cannot be read, and no message repeats the receipt id or what was typed.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installDialogStandIn } from "../../../../../../tests/helpers/dialog-stand-in";
import type { WatchListPage, WatchListRow } from "../policy-watch-client";
import { WatchProblemError } from "../policy-watch-write-door";
import { WatchItem } from "../WatchItemPage";
import { WatchList } from "../WatchListPage";
import { ITEM_ID, NO_ACTIONS, clientOf, itemWith } from "./watch-fixtures";

beforeAll(installDialogStandIn);
afterEach(cleanup);

const RECEIPT_ID = "RCPT-740001XX";
const LODGED = "2027-02-19T00:00:00.000Z";
const CHECKED = "2027-03-01T00:00:00.000Z";
const receipt = (extra: Record<string, unknown> = {}) => ({ receiptId: RECEIPT_ID, lodgedAt: LODGED, status: "under_review" as const, lastCheckedAt: CHECKED, receiptCheck: "fresh" as const, ...extra });

const sections = () => screen.findByTestId("watch-submission");

describe("T079 W2 the submission section (fr_010, nfr_ux_10, us3_1)", () => {
  it.each([
    ["received", "Submission: Received"], ["under_review", "Submission: Under review"], ["closed", "Submission: Closed"],
  ] as const)("us3_1 shows %s as an icon and the words %s, beside the consultation's own status", async (status, words) => {
    render(<WatchItem client={clientOf(itemWith({ receipts: [receipt({ status })] }))} itemId={ITEM_ID} />);
    const section = within(await sections());
    const pill = section.getByTestId("status-pill");
    expect(pill.textContent).toContain(words);
    expect(pill.querySelector("[data-icon]")).not.toBeNull();
    // The consultation's own status is a different pill in the facts card: Open here, and never replaced by the submission's.
    expect(within(screen.getByTestId("policy-watch-item")).getAllByTestId("status-pill").map((each) => each.textContent)).toEqual(expect.arrayContaining([expect.stringContaining("Open")]));
  });

  it("us3_1 shows the receipt id and when it was last checked to a user who has the id, and no id to one who has not", async () => {
    render(<WatchItem client={clientOf(itemWith({ receipts: [receipt()] }))} itemId={ITEM_ID} />);
    expect((await sections()).textContent).toContain(RECEIPT_ID);
    cleanup();
    render(<WatchItem client={clientOf(itemWith({ receipts: [receipt({ receiptId: undefined })], actions: NO_ACTIONS }))} itemId={ITEM_ID} />);
    const text = (await sections()).textContent ?? "";
    expect(text).toContain("Submission: Under review");
    expect(text).not.toContain("RCPT-");
  });

  it("us3_1 says there is no submission when none is recorded", async () => {
    render(<WatchItem client={clientOf(itemWith())} itemId={ITEM_ID} />);
    expect((await sections()).textContent).toContain("No submission recorded.");
  });

  it.each([
    ["busy", "busy"], ["slow", "slow"], ["unavailable", "not available"], ["bad_reply", "could not read"],
  ] as const)("UI-F045-11 a check that failed (%s) keeps the last status and says so in words", async (failureKind, phrase) => {
    render(<WatchItem client={clientOf(itemWith({ receipts: [receipt({ receiptCheck: "failed", failureKind })] }))} itemId={ITEM_ID} />);
    const section = within(await sections());
    expect(section.getByTestId("status-pill").textContent).toContain("Submission: Under review");
    const note = section.getByTestId("watch-receipt-note").textContent ?? "";
    expect(note).toContain("We could not check this submission just now");
    expect(note).toContain(phrase);
    expect(note).toContain("last status we know");
    expect(note).not.toContain(failureKind === "bad_reply" ? "bad_reply" : "undefined");
  });

  it("a receipt that was not checked in this request says the status is the last one known", async () => {
    render(<WatchItem client={clientOf(itemWith({ receipts: [receipt({ receiptCheck: "not_checked" })] }))} itemId={ITEM_ID} />);
    expect((await screen.findByTestId("watch-receipt-note")).textContent).toContain("last status we know");
  });

  it("UI-F045-12 a fresh status that was not saved shows the hub's words and nothing else changes", async () => {
    const statusNote = "This is the latest status. We could not save it just now, so nothing else was changed.";
    render(<WatchItem client={clientOf(itemWith({ receipts: [receipt({ statusStored: false, statusNote })] }))} itemId={ITEM_ID} />);
    expect((await screen.findByTestId("watch-receipt-note")).textContent).toBe(statusNote);
  });

  it("a fresh status that needs no note shows none", async () => {
    render(<WatchItem client={clientOf(itemWith({ receipts: [receipt({ statusStored: true })] }))} itemId={ITEM_ID} />);
    await sections();
    expect(screen.queryByTestId("watch-receipt-note")).toBeNull();
  });
});

describe("T079 W4 the receipt dialog (fr_010, ui_f045_05 to ui_f045_07)", () => {
  async function openDialog(recordReceipt: ReturnType<typeof vi.fn>, item = itemWith()) {
    render(<WatchItem client={clientOf(item, { recordReceipt: recordReceipt as never })} itemId={ITEM_ID} />);
    fireEvent.click(await screen.findByRole("button", { name: "Record a submission receipt" }));
    return within(await screen.findByTestId("watch-receipt-dialog"));
  }
  const type = (dialog: ReturnType<typeof within>, text: string) => fireEvent.change(dialog.getByLabelText("Receipt number"), { target: { value: text } });
  const save = (dialog: ReturnType<typeof within>) => fireEvent.click(dialog.getByRole("button", { name: "Save receipt" }));

  it("offers the button only when the user may record a receipt, and only on a consultation", async () => {
    render(<WatchItem client={clientOf(itemWith({ actions: NO_ACTIONS }))} itemId={ITEM_ID} />);
    await sections();
    expect(screen.queryByRole("button", { name: "Record a submission receipt" })).toBeNull();
    cleanup();
    render(<WatchItem client={clientOf(itemWith({ kind: "policy_item", consultationStatus: undefined }))} itemId={ITEM_ID} />);
    await screen.findByTestId("policy-watch-item");
    expect(screen.queryByRole("button", { name: "Record a submission receipt" })).toBeNull();
  });

  it("us3_1 saves the receipt with a key and only the contract's one property, closes, and shows the saved submission", async () => {
    const saved = itemWith({ receipts: [receipt()] });
    const record = vi.fn(async () => saved);
    const dialog = await openDialog(record);
    type(dialog, RECEIPT_ID);
    save(dialog);
    await waitFor(() => expect(record).toHaveBeenCalledTimes(1));
    const [key, itemId, receiptId] = record.mock.calls[0] as unknown[];
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
    expect([itemId, receiptId]).toEqual([ITEM_ID, RECEIPT_ID]);
    await waitFor(() => expect(screen.queryByTestId("watch-receipt-dialog")).toBeNull());
    expect((await sections()).textContent).toContain("Submission: Under review");
  });

  it.each([
    ["UI-F045-05 wrong form", new WatchProblemError({ status: 400, field: "receiptId" }), "A receipt number starts with RCPT- and has 8 more capital letters or numbers"],
    ["UI-F045-06 unknown at the portal", new WatchProblemError({ status: 409, reason: "receipt_not_found" }), "The portal has no submission with that receipt number."],
    ["UI-F045-07 another consultation", new WatchProblemError({ status: 409, reason: "receipt_other_consultation", receiptConsultationTitle: "SIMULATED DATA – Consultation on distributed energy" }),
      "That receipt is for 'SIMULATED DATA – Consultation on distributed energy'. Record it on that consultation instead."],
    ["not a consultation", new WatchProblemError({ status: 409, reason: "not_a_consultation" }), "Only a consultation can have a submission."],
    ["portal down", new WatchProblemError({ status: 503 }), "We could not save this just now. Nothing was changed. Try again in a minute."],
  ])("%s: says it in words, keeps the dialog open and never repeats the receipt id or the typed text", async (_name, problem, words) => {
    const dialog = await openDialog(vi.fn(async () => { throw problem; }));
    type(dialog, "RCPT-ZZ000000");
    save(dialog);
    const shown = await dialog.findByTestId("save-problem");
    expect(shown.textContent).toContain(words);
    expect(shown.textContent).not.toContain("ZZ000000");
    expect(screen.getByTestId("watch-receipt-dialog").textContent).not.toContain("ZZ000000");
  });

  it("sends nothing and asks for a number when the field is empty", async () => {
    const record = vi.fn();
    const dialog = await openDialog(record);
    save(dialog);
    expect(await dialog.findByText(/A receipt number starts with RCPT-/)).toBeTruthy();
    expect(record).not.toHaveBeenCalled();
  });

  it("closes without sending when the user cancels", async () => {
    const record = vi.fn();
    const dialog = await openDialog(record);
    fireEvent.click(dialog.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByTestId("watch-receipt-dialog")).toBeNull());
    expect(record).not.toHaveBeenCalled();
  });
});

describe("T079 W1 the submission label on a row (fr_010, us3_1)", () => {
  const row = (extra: Partial<WatchListRow> = {}): WatchListRow => ({
    id: ITEM_ID, kind: "consultation", title: "SIMULATED DATA – Consultation on grid connection", organisationName: "SIMULATED DATA Energy Department",
    publishedAt: "2026-11-20T02:00:00Z", closesAt: "2026-12-30T02:00:00Z", consultationStatus: "open", suggestionCount: 0, ...extra,
  });
  const page = (items: WatchListRow[]): WatchListPage => ({ items, sourceHealth: { latestReadFailed: false }, organisations: [] });
  const listOf = (items: WatchListRow[]) => clientOf(itemWith(), { listItems: vi.fn(async () => page(items)) });

  it("us3_1 shows each row's submission as an icon and words beside its Open or Closed, and never the receipt id", async () => {
    render(<WatchList client={listOf([row({ receipts: [receipt({ receiptId: undefined, status: "closed" })] })])} />);
    const found = within(await screen.findByTestId("watch-row"));
    const pills = found.getAllByTestId("status-pill");
    expect(pills.map((each) => each.textContent)).toEqual(expect.arrayContaining([expect.stringContaining("Open"), expect.stringContaining("Submission: Closed")]));
    for (const pill of pills) expect(pill.querySelector("[data-icon]")).not.toBeNull();
  });

  it("us3_1 a row with no receipt shows no submission label", async () => {
    render(<WatchList client={listOf([row()])} />);
    const found = within(await screen.findByTestId("watch-row"));
    expect(found.queryByText(/Submission:/)).toBeNull();
  });
});
