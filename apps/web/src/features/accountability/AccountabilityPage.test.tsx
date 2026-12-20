// @vitest-environment jsdom
// F-026 T030 (TS-14; FR-004, FR-014, FR-015, FR-016, F-050 FR-030, NFR-002, NFR-UX-09, NFR-UX-10): the list page.
// - Every text of accountability-messages.ts reads at Year 8 or below. The measure is the Flesch-Kincaid grade level, as
//   F-021's reading-level test names it: grade = 0.39 x (words / sentences) + 11.8 x (syllables / words) - 15.59. A text
//   of fewer than six words is a label, held instead to no word of five or more syllables. The test counts the texts.
// - The total is in words ("3 items", "1 item"); owner headings and pinned sub-headings hold no digit.
// - The empty state is one sentence and "Clear filters", the same when nothing exists and when nothing is visible (S3).
// - Busy and unavailable show F-013's words with "Try again" (UI-07).
// - The saved-views place is kept and shows no menu.
// The page is given a client that answers with rows of the pack's cases; the browser half is accountability-states.spec.ts.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RecordsProblem } from "../../shared/records/records-client";
import { rowOfCase, type ViewRow } from "../../../../../tests/support/accountability-rows";
import type { AccountabilityClient, AccountabilityListPage } from "./accountability-client";
import { ACCOUNTABILITY_WORDS, droppedFilterWords, totalWords } from "./accountability-messages";
import { AccountabilityPage } from "./AccountabilityPage";

afterEach(cleanup);
beforeEach(() => { window.history.pushState({}, "", "/accountability"); });

function pageOf(rows: ViewRow[], extra: Partial<AccountabilityListPage> = {}): AccountabilityListPage {
  return { rows, pageSize: 25, total: rows.length, complete: true, droppedFilters: 0, appliedFilters: { status: "all-open" }, arrange: "owner", ...extra };
}

function clientAnswering(answer: () => Promise<AccountabilityListPage>): AccountabilityClient {
  return {
    listItems: answer,
    getBoard: () => Promise.reject(new RecordsProblem("unavailable")),
    listOwners: () => Promise.resolve({ owners: [], complete: true }),
  };
}

const show = (answer: () => Promise<AccountabilityListPage>) => render(<AccountabilityPage client={clientAnswering(answer)} />);

// ---- the reading-level measure (Flesch-Kincaid grade, as F-021's test) ----
function syllablesOf(word: string): number {
  const letters = word.toLowerCase().replace(/[^a-z]/g, "");
  if (letters === "") return 0;
  const groups = letters.match(/[aeiouy]+/g)?.length ?? 0;
  const silentE = /[^aeiouy]e$/.test(letters) && !/le$/.test(letters) ? 1 : 0;
  return Math.max(1, groups - silentE);
}
function tooHard(text: string): string | undefined {
  const words = text.split(/\s+/).filter((word) => /[a-z0-9]/i.test(word));
  if (words.length < 6) return words.find((word) => syllablesOf(word) > 4);
  const sentences = Math.max(1, text.split(/[.!?:]+(?:\s|$)/).filter((part) => /[a-z0-9]/i.test(part)).length);
  const syllables = words.reduce((total, word) => total + Math.max(1, syllablesOf(word)), 0);
  const grade = 0.39 * (words.length / sentences) + 11.8 * (syllables / words.length) - 15.59;
  return grade > 8 ? `${grade.toFixed(1)}: ${text}` : undefined;
}

describe("the words (NFR-002)", () => {
  it("nfr_002 every message reads at Year 8 or below, and the test read some", () => {
    const texts = [...Object.values(ACCOUNTABILITY_WORDS), totalWords(1), totalWords(12), droppedFilterWords(1), droppedFilterWords(2)];
    expect(texts.length).toBeGreaterThan(5);
    expect(texts.map(tooHard).filter((found) => found !== undefined)).toEqual([]);
  });
});

describe("the list page (FR-004, FR-014)", () => {
  it("fr_014 the total is in words, and owner and pinned headings hold no digit", async () => {
    show(async () => pageOf(["ACV-COM-OVD", "ACV-COM-DUESOON", "ACV-ISS-OPEN"].map(rowOfCase)));
    expect(await screen.findByText("3 items")).toBeTruthy();
    const groups = screen.getAllByTestId("owner-group");
    expect(groups.length).toBe(2);
    for (const group of groups) expect(within(group).getAllByRole("heading")[0].textContent).not.toMatch(/\d/);
    for (const pinned of screen.getAllByTestId("pinned-group")) expect(within(pinned).getByRole("heading").textContent).not.toMatch(/\d/);
  });

  it("fr_014 one item is 1 item", async () => {
    show(async () => pageOf([rowOfCase("ACV-ISS-OPEN")]));
    expect(await screen.findByText("1 item")).toBeTruthy();
  });

  it("fr_004 the saved-views place is kept and shows no menu", async () => {
    show(async () => pageOf([rowOfCase("ACV-ISS-OPEN")]));
    const place = await screen.findByTestId("saved-views-place");
    expect(within(place).queryAllByRole("button")).toEqual([]);
    expect(within(place).queryAllByRole("menu")).toEqual([]);
  });
});

describe("the empty state (FR-015)", () => {
  it("fr_015 nothing exists and nothing visible give the same sentence and Clear filters", async () => {
    show(async () => pageOf([]));
    const nothing = await screen.findByTestId("accountability-empty");
    expect(nothing.textContent).toContain(ACCOUNTABILITY_WORDS.noMatch);
    expect(within(nothing).getByRole("button", { name: ACCOUNTABILITY_WORDS.clearFilters })).toBeTruthy();
    expect(nothing.textContent).not.toMatch(/\d/);
    const first = nothing.outerHTML;
    cleanup();
    show(async () => pageOf([], { appliedFilters: { status: "all-open", stakeholder: { id: rowOfCase("ACV-HIDDEN-ONLY").id, kind: "person", displayName: "S3" } } }));
    expect((await screen.findByTestId("accountability-empty")).outerHTML).toBe(first);
  });
});

describe("busy and unavailable (FR-016, UI-07)", () => {
  it.each([
    ["throttled", "The hub is busy right now. Try again in a minute."],
    ["unavailable", "Something went wrong getting these records. Try again."],
  ] as const)("fr_016 %s shows F-013's words and Try again", async (kind, words) => {
    show(() => Promise.reject(new RecordsProblem(kind)));
    expect(await screen.findByText(words)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
