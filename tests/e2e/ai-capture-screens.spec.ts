// F-020 T066, T067 (TS T-SCR-01; FR-032, NFR-UX-05, P21): the pictures of AIC-01 to AIC-13 of contracts/ai-capture-screens-ui.md,
// at 1440 by 900 and 390 by 844 in the light theme, and AIC-02 and AIC-06 also dark and contrast at 1440, taken from the started
// system and stored under specs/020-ai-capture-inbound/evidence/screens/.
//   - Taking them: `npm run test:e2e:shots-ai-capture` (AI_CAPTURE_SHOTS=1). A normal run skips that part.
//   - Checking them: a normal run lists the thirteen states and fails for each state that has no picture, so a state cannot be
//     forgotten. The comparison with design-system 12.3 is the person's, and its result is in implementation-notes.md.
import { existsSync, mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { waitUntilLoaded } from "./design-screens";
import { resetRecords, webMode } from "./framework-support";
import {
  AIC_IDS, AIC_STATES, ALSO_DARK_AND_CONTRAST, PICTURE_FOLDER, PICTURE_SIZES, WHAT_THE_PICTURE_SHOWS, picturesOf, setAiSwitch, setAssistantFault,
} from "./ai-capture-states";
import { everyFieldSuggest } from "./ai-capture-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");

test.describe("T-SCR-01 every state has its pictures", () => {
  test("the states are AIC-01 to AIC-13, each with one reach", () => {
    expect(AIC_STATES.map((state) => state.id)).toEqual([...AIC_IDS]);
    expect(AIC_IDS).toHaveLength(13);
  });

  for (const id of AIC_IDS) {
    test(`${id} has ${picturesOf(id).length} pictures in ${PICTURE_FOLDER}`, () => {
      const missing = picturesOf(id).filter((file) => !existsSync(`${PICTURE_FOLDER}/${file}`));
      expect(missing, `pictures of ${id} not taken (run npm run test:e2e:shots-ai-capture)`).toEqual([]);
    });
  }
});

// ----- taking the pictures -------------------------------------------------------------------------------------------

const TAKING = process.env.AI_CAPTURE_SHOTS;

test.describe("taking the pictures", () => {
  test.skip(!TAKING, "Set AI_CAPTURE_SHOTS to take the pictures.");
  test.beforeAll(() => mkdirSync(PICTURE_FOLDER, { recursive: true }));
  test.beforeEach(async ({ request }) => {
    await resetRecords(request);
    await everyFieldSuggest(request);
  });
  test.afterEach(async ({ request }) => {
    await setAssistantFault(request, "none");
    await setAiSwitch(request, true);
  });

  async function shoot(page: Page, name: string): Promise<void> {
    await page.mouse.move(0, 0);
    await page.screenshot({ path: `${PICTURE_FOLDER}/${name}.png`, animations: "disabled" });
  }

  /** The app draws dark and contrast only inside a Teams tab (F-010 FR-028), so the picture applies the same values. */
  async function wearValueSet(page: Page, set: "dark" | "contrast"): Promise<void> {
    const values: Record<string, string> = {};
    const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
    applyTokens(set, {}, collector as unknown as HTMLElement);
    await page.evaluate((properties) => {
      for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value);
    }, values);
  }

  for (const state of AIC_STATES) {
    for (const [width, height] of PICTURE_SIZES) {
      test(`${state.id} at ${width}`, async ({ page, request }) => {
        await page.setViewportSize({ width, height });
        await state.reach(page, request);
        // The preparing line is the state itself: the page is not waited on for what never arrives.
        if (state.id !== "AIC-01") await waitUntilLoaded(page);
        // The state's own part is brought to the middle of the window, so a narrow screen pictures it and not the top of the page.
        await WHAT_THE_PICTURE_SHOWS[state.id](page).evaluate((element) => element.scrollIntoView({ block: "center" }));
        await page.waitForTimeout(500);
        await shoot(page, `${state.id}-light-${width}`);
        if (ALSO_DARK_AND_CONTRAST.includes(state.id) && width === 1440) {
          for (const set of ["dark", "contrast"] as const) {
            await wearValueSet(page, set);
            await shoot(page, `${state.id}-${set}-${width}`);
          }
        }
      });
    }
  }
});
