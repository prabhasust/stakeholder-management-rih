// F-030 T031 (T-PIC-01): pictures of the briefing screens for a person's side-by-side comparison with design system section 12.2. They are taken only
// when BRIEFING_SHOTS=take is set, and saved under test-results/briefing-pictures/. The spec checks nothing else.
import { test } from "@playwright/test";
import { moveTo } from "./framework-support";
import { generate, openableEntries, openPackPage, showEvidence } from "./briefing-support";

const TAKE = process.env.BRIEFING_SHOTS === "take";
const FOLDER = "test-results/briefing-pictures";

for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]] as const) {
  test.describe(`pictures at ${width} px`, () => {
    test.skip(!TAKE, "set BRIEFING_SHOTS=take to take the pictures");
    test.use({ viewport: { width, height } });

    test("form, pack, evidence and preview", async ({ page }) => {
      const entry = openableEntries()[0];
      await openPackPage(page, entry);
      await page.screenshot({ path: `${FOLDER}/form-${width}.png`, fullPage: true });
      await moveTo(page, "/briefings");
      await page.getByTestId("briefing-issues").waitFor();
      await page.screenshot({ path: `${FOLDER}/briefings-${width}.png`, fullPage: true });
      await moveTo(page, `/briefings/for/${entry.subjectKind}/${encodeURIComponent(entry.subjectId)}`);
      await generate(page);
      await page.screenshot({ path: `${FOLDER}/pack-${width}.png`, fullPage: true });
      await showEvidence(page);
      await page.screenshot({ path: `${FOLDER}/evidence-${width}.png`, fullPage: true });
      await page.getByRole("button", { name: "Preview" }).click();
      await page.getByTestId("briefing-preview").waitFor();
      await page.screenshot({ path: `${FOLDER}/preview-${width}.png` });
    });
  });
}
