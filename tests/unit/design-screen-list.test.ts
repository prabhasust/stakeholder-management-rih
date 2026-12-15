// F-051 T016 (TS-14; FR-044, FR-056; SC-017): the screen list is complete. The "Screens" table of plan.md says which
// screens exist; this test reads its row numbers and fails when a row, or a named state of a row, has no entry in
// tests/e2e/design-screens.ts. A screen left off the list is never themed-checked, scanned or photographed, so the
// gap has to fail here.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue";
import { routesWithoutRow } from "../../scripts/list-routes";
import { DESIGN_SCREENS, NOT_ON_THE_BASE, type DesignScreen } from "../e2e/design-screens";
import { RISK_DIALOGS } from "../e2e/risk-screen-list";

const PLAN = readFileSync("specs/051-design-system-families-for/plan.md", "utf8");

/** The row numbers of the plan's "Screens" table. */
function planRows(): number[] {
  const section = PLAN.split("## Screens (FR-056)")[1].split("\n## ")[0];
  return [...section.matchAll(/^\| (\d+) \|/gm)].map((match) => Number(match[1]));
}

/** Every `Situation` the sign-in screen can be given, read from the type, so a new one fails here until listed. */
function signInSituations(): string[] {
  const type = readFileSync("apps/web/src/shared/situation.ts", "utf8").split("export type Situation =")[1].split(";")[0];
  return [...type.matchAll(/"([a-z_]+)"/g)].map((match) => match[1]);
}

/** The states each row must show. A row not named here needs at least one entry. */
const NAMED_STATES: Record<number, readonly string[]> = {
  1: ["first visit", ...signInSituations()],
  6: NAVIGATION_CATALOGUE.filter((item) => !item.built).map((item) => item.itemKey),
  // F-052 (FR-013): the theme is checked on every state a person can meet, not only the loaded one.
  12: ["card view", "table view", "detail panel", "card selected", "loading", "empty", "no match", "error"],
  13: ["card view", "table view"],
  14: ["summary", "details", "roles seen", "linked records", "owners"],
  15: ["people", "tree", "owners"],
  16: ["error"],
  17: ["error"],
  24: ["list", "record", "page"],
  25: ["empty", "answer"],
  26: [
    "engager view", "form error", "form refused", "form foot", "edit form", "edit form error", "remove confirmation",
    "removed empty", "source panel", "source panel error", "interaction not found", "person history",
    "person history empty", "person history error", "person history no match", "organisation history",
  ],
  // F-023's screens and the dialogs of its own list (tests/e2e/risk-screen-list.ts), so a new one fails here.
  27: [
    "risk register", "risk page", "new risk form", "Home risk matrix", "risk matrix view", "escalated risks", "edit risk form",
    ...RISK_DIALOGS.map((entry) => entry.id),
  ],
};

function missing(screens: readonly DesignScreen[], notOnTheBase: readonly number[]): string[] {
  const gaps: string[] = [];
  for (const row of planRows()) {
    const entries = screens.filter((screen) => screen.row === row);
    if (entries.length === 0 && !notOnTheBase.includes(row)) gaps.push(`row ${row}`);
    const shown = new Set(entries.flatMap((entry) => entry.states));
    for (const state of NAMED_STATES[row] ?? []) if (!shown.has(state)) gaps.push(`row ${row}: ${state}`);
  }
  return gaps;
}

describe("the design screen list", () => {
  it("has an entry for every row and named state of the plan's Screens table", () => {
    expect(planRows().length).toBeGreaterThanOrEqual(27);
    expect(missing(DESIGN_SCREENS, NOT_ON_THE_BASE.map((entry) => entry.row))).toEqual([]);
  });

  it("names a row of the table and a state in every entry, with a unique file-safe id", () => {
    for (const screen of DESIGN_SCREENS) {
      expect(planRows(), screen.id).toContain(screen.row);
      expect(screen.states.length, screen.id).toBeGreaterThan(0);
      expect(screen.id).toMatch(/^[a-z0-9-]+$/);
    }
    expect(new Set(DESIGN_SCREENS.map((screen) => screen.id)).size).toBe(DESIGN_SCREENS.length);
  });

  it("finds a planted gap: a list without its archive dialog is incomplete", () => {
    const planted = DESIGN_SCREENS.filter((screen) => screen.row !== 18);
    expect(missing(planted, NOT_ON_THE_BASE.map((entry) => entry.row))).toContain("row 18");
  });

  it("calls a row 'not on the base' only while its screens are not in the web app", () => {
    for (const absent of NOT_ON_THE_BASE) {
      if (absent.sourceFolder !== undefined) expect(existsSync(absent.sourceFolder), `row ${absent.row}`).toBe(false);
      expect(DESIGN_SCREENS.some((screen) => screen.row === absent.row), `row ${absent.row}`).toBe(false);
    }
  });

  it("keeps F-050's 12 screens first and in order, because F-050's specs pick them by position", () => {
    expect(DESIGN_SCREENS.slice(0, 12).map((screen) => screen.id)).toEqual([
      "shell-sign-in", "shell-home", "shell-cannot-open", "shell-cannot-find", "framework-list", "framework-organisation-page",
      "register-stakeholder-list", "register-organisation-list", "register-person-page", "register-organisation-page",
      "register-new-person-form", "register-new-organisation-form",
    ]);
  });

  it("has a table row for every route of the web app", () => {
    expect(routesWithoutRow()).toEqual([]);
  });
});
