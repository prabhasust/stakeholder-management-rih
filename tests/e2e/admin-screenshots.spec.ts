// F-034 T039 (DEC-F034-19, constitution P21; T-AUX-04): a picture of every named state of the administration screens.
// Every state at 1440x900 and 390x844 in light; rows 1 to 6 also in dark and contrast. Run with ADMIN_SHOTS=1: the pictures go to
// specs/034-administration/evidence/screens/<state-id>.<size>.<set>.png for the G5 pack and the comparison table.
// The list is complete or the spec fails: the last test counts the files against the states, so a state that cannot be
// reached is a failure and never a missing picture. Shell menu pictures (row 7) are taken by `admin-shell-menu` below.
import { mkdirSync, readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { showScreen, type DesignScreen, type ValueSet } from "./design-screens";
import { userWithRole } from "./design-screen-states";
import { ADMIN_STATES, THEMED_ROWS, userOfState, type AdminState } from "./admin-screen-states";

const FOLDER = "specs/034-administration/evidence/screens";
const SIZES = { "1440": { width: 1440, height: 900 }, "390": { width: 390, height: 844 } } as const;

test.skip(process.env.ADMIN_SHOTS !== "1", "Set ADMIN_SHOTS=1 to take the evidence pictures.");
test.describe.configure({ mode: "serial" });

const screenOf = (state: AdminState): DesignScreen => ({
  id: state.id, row: state.row, states: [state.state], feature: "F-034", user: userOfState(state), staysLoading: state.loading, open: state.open,
});

/** The sets a state is pictured in: light always, dark and contrast for rows 1 to 6. */
const setsOf = (state: AdminState): ValueSet[] => ((THEMED_ROWS as readonly number[]).includes(state.row) ? ["light", "dark", "contrast"] : ["light"]);

export const EXPECTED_PICTURES = ADMIN_STATES.flatMap((state) =>
  Object.keys(SIZES).flatMap((size) => setsOf(state).map((set) => `${state.id}.${size}.${set}.png`)));

for (const state of ADMIN_STATES) {
  for (const [size, viewport] of Object.entries(SIZES)) {
    for (const set of setsOf(state)) {
      test(`${state.id} at ${size} in ${set}`, async ({ page }) => {
        mkdirSync(FOLDER, { recursive: true });
        await page.setViewportSize(viewport);
        await showScreen(page, screenOf(state), set);
        await page.screenshot({ path: `${FOLDER}/${state.id}.${size}.${set}.png`, fullPage: true });
      });
    }
  }
}

// Row 7: the shell menu, "Admin" for the administrator and "Access report" for the reviewer, sidebar at 1440 and the More panel at 390.
for (const [id, role, item] of [["shell-menu-admin", "hub_administrator", "admin"], ["shell-menu-access-report", "compliance_reviewer", "access-report"]] as const) {
  for (const [size, viewport] of Object.entries(SIZES)) {
    test(`${id} at ${size} in light`, async ({ page }) => {
      mkdirSync(FOLDER, { recursive: true });
      await page.setViewportSize(viewport);
      const screen: DesignScreen = {
        id, row: 7, states: ["shell menu"], feature: "F-034", user: userWithRole(role),
        open: async (shown) => {
          if (viewport.width < 768) {
            await shown.getByTestId("bottom-bar-more").click();
            await expect(shown.getByTestId("more-panel").getByTestId(`nav-item-${item}`)).toBeVisible();
          } else {
            await expect(shown.getByTestId(`nav-item-${item}`)).toBeVisible();
          }
        },
      };
      await showScreen(page, screen, "light");
      await page.screenshot({ path: `${FOLDER}/${id}.${size}.light.png`, fullPage: true });
    });
  }
}

test("one picture for every state, size and set", () => {
  const written = new Set(readdirSync(FOLDER).filter((name) => name.endsWith(".png")));
  const expected = [
    ...EXPECTED_PICTURES,
    ...["shell-menu-admin", "shell-menu-access-report"].flatMap((id) => ["1440", "390"].map((size) => `${id}.${size}.light.png`)),
  ];
  expect(expected.filter((name) => !written.has(name)), "missing pictures").toEqual([]);
});
