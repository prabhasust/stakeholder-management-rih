// @vitest-environment jsdom
// F-015 T015 (TS-20, unit part; FR-002, FR-006, FR-008, NFR-002, NFR-UX-04, NFR-UX-05): the lens and its words. The words
// W-01 to W-17 are exact; two labelled groups each hold "Any" and one pill per role; "All contexts" sets both groups to "Any"
// in one action; arrow keys move within a group and Tab between; the chosen pill shows a tick and its words, not colour alone;
// the summary is a polite live region.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ROLE_LENS_KEY } from "../shell/browser-marks";
import type { RoleLensClient } from "./role-lens-client";
import { RoleLens } from "./RoleLens";
import { RoleLensEmpty } from "./RoleLensEmpty";
import { RoleLensProvider } from "./role-lens-session";
import { RoleLensSummary } from "./RoleLensSummary";
import * as words from "./role-lens-words";

/** A tap and keys, as the person's (the repository holds no user-event package, so fireEvent stands in). */
const userEvent = {
  click: async (element: Element) => { fireEvent.click(element); },
  /** Keys such as "{ArrowRight}{ArrowLeft}", each sent to the control that has the focus. */
  keyboard: async (keys: string) => {
    for (const [, key] of keys.matchAll(/\{(\w+)\}/g)) fireEvent.keyDown(document.activeElement ?? document.body, { key });
  },
};

const OWNER = "11111111-1111-4111-8111-111111111111";
const REGULATOR = "22222222-2222-4222-8222-222222222222";
const FORMER = "44444444-4444-4444-8444-444444444444";
const DISTRIBUTOR = "33333333-3333-4333-8333-333333333333";

const client: RoleLensClient = {
  getChoices: async () => ({
    internalRoles: [{ id: DISTRIBUTOR, name: "Distributor", retired: false }],
    externalRoles: [
      { id: OWNER, name: "Owner", retired: false }, { id: REGULATOR, name: "Regulator", retired: false }, { id: FORMER, name: "Former Liaison", retired: true },
    ],
  }),
};

const page = () => (
  <RoleLensProvider client={client}><RoleLens /><RoleLensSummary /><RoleLensEmpty /></RoleLensProvider>
);

beforeEach(() => { window.sessionStorage.clear(); });
afterEach(cleanup);

describe("TS-20 the words (NFR-002)", () => {
  it("nfr_002 W-01 to W-17 are exactly the contract's words", () => {
    expect([words.W01_ALL_CONTEXTS, words.W02_INTERNAL_GROUP, words.W02_EXTERNAL_GROUP, words.W03_ANY]).toEqual(["All contexts", "Internal role", "External role", "Any"]);
    expect(words.retiredPillWords("Former Liaison")).toBe("Former Liaison Retired");
    expect(words.summaryOneRole("Regulator")).toBe("Showing records where someone was Regulator");
    expect(words.summaryTwoRoles("Distributor", "Regulator")).toBe("Showing records where someone was Distributor and someone was Regulator");
    expect(words.W07_PERSON_PAGE).toBe("These are records where anyone held the chosen role, not only this person.");
    expect(words.W08_EMPTY).toBe("None of the records you can see had someone in the chosen role.");
    expect(words.W09_SHOW_ALL).toBe("Show all contexts");
    expect(words.W10_BUSY).toBe("The hub is busy right now, so this list could not be filtered. Your role choice is kept. Try again in a moment.");
    expect(words.W11_TRY_AGAIN).toBe("Try again");
    expect(words.tileWithRole(3)).toBe("3 with the chosen role");
    expect(words.W15_MAY_BE_SHORT).toBe("This list may not show every record with the chosen role. Choose another filter to narrow it.");
    expect(words.W16_AI_SUGGESTED).toBe("AI suggested");
    expect(words.W17_AI_SUGGESTED_SPOKEN).toBe("Role suggested by AI. Confirm it, choose another role or remove the person.");
  });

  it("nfr_002 no word is the word persona or scope", () => {
    const every = Object.values(words).map((word) => (typeof word === "function" ? (word as (...texts: string[]) => string)("x", "y") : word)).join(" ").toLowerCase();
    expect(every).not.toMatch(/persona|scope/);
  });
});

describe("TS-20 the lens controls (FR-002)", () => {
  it("fr_002 shows All contexts and two labelled groups, each with Any and one pill per role, retired last with the word", async () => {
    render(page());
    const external = await screen.findByRole("radiogroup", { name: "External role" });
    const internal = screen.getByRole("radiogroup", { name: "Internal role" });
    expect(within(internal).getAllByRole("radio").map((pill) => pill.textContent)).toEqual(["Any", "Distributor"]);
    expect(within(external).getAllByRole("radio").map((pill) => pill.textContent)).toEqual(["Any", "Owner", "Regulator", "Former Liaison Retired"]);
    expect(screen.getByRole("button", { name: "All contexts" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("nfr_ux_05 shows a skeleton of three pills while the roles load", () => {
    render(<RoleLensProvider client={{ getChoices: () => new Promise(() => undefined) }}><RoleLens /></RoleLensProvider>);
    expect(screen.getByTestId("role-lens-skeleton").children).toHaveLength(3);
  });

  it("fr_002 'All contexts' sets both groups to Any in one action", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: DISTRIBUTOR, externalRole: REGULATOR }));
    render(page());
    expect((await screen.findByRole("radio", { name: "Regulator" })).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("radio", { name: "Distributor" }).getAttribute("aria-checked")).toBe("true");
    await userEvent.click(screen.getByRole("button", { name: "All contexts" }));
    const checked = screen.getAllByRole("radio", { checked: true }).map((pill) => pill.textContent);
    expect(checked).toEqual(["Any", "Any"]);
  });

  it("nfr_ux_04 arrow keys move within a group and Tab moves between the controls", async () => {
    render(page());
    const owner = await screen.findByRole("radio", { name: "Owner" });
    await userEvent.click(owner);
    // A click by a person also gives the control the focus; fireEvent does not.
    owner.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Regulator", checked: true })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "Regulator" }));
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(screen.getAllByRole("radio", { checked: true }).map((pill) => pill.textContent)).toContain("Any");
    // Tab leaves the group: only the chosen pill of each group is in the tab order.
    const tabbable = screen.getAllByRole("radio").filter((pill) => pill.tabIndex === 0);
    expect(tabbable).toHaveLength(2);
  });

  it("nfr_ux_04 the chosen pill carries a tick and its words, not colour alone, and aria-checked", async () => {
    render(page());
    await userEvent.click(await screen.findByRole("radio", { name: "Owner" }));
    const chosen = screen.getByRole("radio", { name: "Owner" });
    expect(chosen.getAttribute("aria-checked")).toBe("true");
    expect(chosen.querySelector('[data-icon="good"]')).not.toBeNull();
    expect(chosen.textContent).toBe("Owner");
    expect(screen.getByRole("radio", { name: "Regulator" }).querySelector("[data-icon]")).toBeNull();
  });

  it("fr_006 the summary is a polite live region and names the chosen role(s) in W-05 and W-06 words", async () => {
    render(page());
    const summary = screen.getByTestId("role-lens-summary");
    expect(summary.getAttribute("aria-live")).toBe("polite");
    expect(summary.textContent).toBe("");
    await userEvent.click(await screen.findByRole("radio", { name: "Regulator" }));
    expect(summary.textContent).toBe("Showing records where someone was Regulator");
    await userEvent.click(screen.getByRole("radio", { name: "Distributor" }));
    expect(summary.textContent).toBe("Showing records where someone was Distributor and someone was Regulator");
  });

  it("fr_008 the empty state is W-08 with one action, Show all contexts, which clears the choice", async () => {
    render(page());
    await userEvent.click(await screen.findByRole("radio", { name: "Owner" }));
    expect(screen.getByTestId("empty-state").textContent).toBe("None of the records you can see had someone in the chosen role.");
    await userEvent.click(screen.getByRole("button", { name: "Show all contexts" }));
    expect(screen.getAllByRole("radio", { checked: true }).map((pill) => pill.textContent)).toEqual(["Any", "Any"]);
  });
});
