// @vitest-environment jsdom
// F-051 T044 (TS-05, TS-08; FR-029, FR-030, SC-014): Home and the header give what the theme answer key says, case by
// case and for every seeded profile. The expected values are read from the key, never typed here. The browser half
// (the merged pages' tiles and the greeting with the user's own name) is tests/e2e/design-home.spec.ts.
// Synthetic data only.
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { mayCreateRecords } from "../../../data/synthetic/families-answer-key";
import { familiesUser, loadFamiliesPlan, type FamiliesProfileKey } from "../../../data/synthetic/families-items";
import type { RecordsClient } from "../../../apps/web/src/shared/records/records-client";
import { RecordsSessionProvider } from "../../../apps/web/src/shared/records/records-context";
import type { SeededHubUserEntry } from "../../../data/synthetic/seeded-users";
import { allowedItemKeys, type HubRoleId } from "../../../packages/navigation-catalogue";
import { Header } from "../../../apps/web/src/features/shell/components/Header";
import { greetingOf } from "../../../apps/web/src/features/shell/components/pages/greeting";
import { HomePage } from "../../../apps/web/src/features/shell/components/pages/HomePage";
import { registerHomeCard } from "../../../apps/web/src/shared/records/home-card-registry";
import { RecordsProblem, type TrustFacts } from "../../../apps/web/src/shared/records/records-client";
import { registerFeaturePage } from "../../../apps/web/src/shared/shell/feature-pages";
import { registerHeaderControl, type HeaderPlace } from "../../../apps/web/src/shared/shell/header-controls";
import { webSettingsFixture } from "../../helpers/web-settings-fixture";

interface Entry { caseId: string; profile: FamiliesProfileKey; kind: string; expected: Record<string, unknown> }
const key = JSON.parse(readFileSync("data/synthetic/generated/families-answer-key.json", "utf8")) as { referenceDate: string; entries: Entry[] };
const casesOf = (kind: string) => key.entries.filter((entry) => entry.kind === kind);
const plan = loadFamiliesPlan();
const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
const settings = webSettingsFixture("simulated");
const trust: TrustFacts = { whoCanSee: "Your team", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };

const removers: Array<() => void> = [];
afterEach(() => {
  cleanup();
  removers.splice(0).forEach((remove) => remove());
});

async function renderHome(allowedKeys: readonly string[], roles: readonly string[] = []) {
  // The signed-in user's actions, which decide the way in to logging (F-051 FR-040).
  const business = mayCreateRecords({ roles }) ? ["view", "create"] : ["view"];
  const client = { getMyAccess: async () => ({ roles: [...roles], actions: { business } }) } as unknown as RecordsClient;
  render(
    <RecordsSessionProvider session={{ client, userId: "u" }}>
      <HomePage allowedKeys={allowedKeys} appName="Stakeholder hub" />
    </RecordsSessionProvider>,
  );
  await screen.findByRole("region", { name: "Open risks" });
}

describe("the greeting cases", () => {
  it.each(casesOf("greeting"))("$caseId", ({ expected }) => {
    const { clock, greeting } = expected as { clock: string; greeting: string };
    const firstName = greeting.split(", ")[1];
    expect(greetingOf(new Date(`${key.referenceDate}T${clock}:00+11:00`), `${firstName} Example`)).toBe(greeting);
  });
});

describe("the tiles, with a test page registered for all four", () => {
  const cases = casesOf("home-tiles").filter((entry) => entry.expected.registrations === "all-four-test-pages");

  it("has a case for every profile of the plan", () => {
    expect(cases.map((entry) => entry.profile).sort()).toEqual(Object.keys(plan.testUserProfiles).sort());
  });

  it.each(cases)("$profile", async ({ profile, expected }) => {
    for (const item of ["interactions", "briefings", "my-commitments", "stakeholders"]) {
      removers.push(registerFeaturePage(item, { ownsSubPaths: false, render: () => null }));
    }
    const { shown, absent, hero } = expected as { shown: string[]; absent: string[]; hero: boolean };
    const roles = familiesUser(plan, profile, users).roles as HubRoleId[];
    await renderHome(allowedItemKeys(roles, settings.shell.navigation), roles);
    for (const tile of shown) await waitFor(() => expect(screen.queryByTestId(`home-tile-${tile}`), tile).not.toBeNull());
    for (const tile of absent) expect(screen.queryByTestId(`home-tile-${tile}`), tile).toBeNull();
    expect(screen.queryByRole("button", { name: "Log an interaction" }) !== null).toBe(hero);
  });
});

const ROW_TITLES: Record<string, string> = {
  "due-soon": "Due soon", "recent-changes": "Recent changes", "to-confirm": "To confirm",
  "needs-attention": "Needs your attention", "open-risks": "Open risks",
};

describe("the rows cases", () => {
  it.each(casesOf("home-rows"))("$caseId", async ({ expected }) => {
    const { registrations, rows } = expected as { registrations: string; rows: Array<{ row: string; state: string; itemCount: number }> };
    if (registrations !== "none") {
      removers.push(registerHomeCard({
        row: "due-soon", id: "key-card",
        load: async () => {
          if (registrations === "test-card-refused") throw new RecordsProblem("not_allowed");
          return ["First", "Second"].map((title, index) => ({ title, href: `/stakeholders?item=${index}`, trust }));
        },
      }));
    }
    await renderHome([]);
    for (const { row, state, itemCount } of rows) {
      const card = screen.getByRole("region", { name: ROW_TITLES[row] });
      await waitFor(() => expect(within(card).queryAllByRole("link"), row).toHaveLength(itemCount));
      const sentence = /will appear here|will be counted here/;
      await waitFor(() => expect(sentence.test(card.textContent ?? ""), row).toBe(state === "empty-state"));
    }
  });
});

describe("the header control cases", () => {
  it.each(casesOf("header-controls"))("$expected.switchState", ({ expected }) => {
    const { switchState, shown } = expected as { switchState: string; shown: string[] };
    render(<Header shell={settings.shell} view={{ displayName: "Synthetic Person", roles: ["se_lead"] }} onSignOut={() => {}} />);
    if (switchState !== "none-registered") {
      const place = switchState.replace("-registered", "") === "ask" ? "ask" : "capture-inbox";
      act(() => { removers.push(registerHeaderControl({ place: place as HeaderPlace, render: () => <button type="button">{place}</button> })); });
    }
    expect(screen.queryByTestId("header-search") !== null).toBe(shown.includes("search"));
    for (const place of ["ask", "capture-inbox"]) {
      expect(screen.getByTestId(`header-place-${place}`).childElementCount > 0, place).toBe(shown.includes(place));
    }
  });
});
