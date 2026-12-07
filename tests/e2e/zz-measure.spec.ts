// Temporary measuring aid; removed before the run ends.
import { test } from "@playwright/test";
import { DESIGN_SCREENS, showScreen } from "./design-screens";

for (const id of ["register-stakeholder-list", "register-organisation-list"]) {
  test(`measure ${id}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await showScreen(page, DESIGN_SCREENS.find((screen) => screen.id === id)!, "light");
    await page.locator(".list-table-wrap tbody tr").first().waitFor();
    const facts = await page.evaluate(() => {
      const wrap = document.querySelector(".list-table-wrap")!;
      const widest = (index: number) =>
        [...wrap.querySelectorAll("tbody tr")].map((row) => row.children[index]!.textContent ?? "").sort((a, b) => b.length - a.length)[0];
      return {
        wrap: wrap.clientWidth,
        scroll: wrap.scrollWidth,
        columns: [...wrap.querySelectorAll("thead th")].map((th, index) => [th.textContent, Math.round(th.getBoundingClientRect().width), widest(index)]),
        marks: [...wrap.querySelectorAll(".register-marks")].map((m) => `${Math.round(m.getBoundingClientRect().width)} ${m.textContent}`).sort().reverse().slice(0, 4),
      };
    });
    console.log("MEASURE", JSON.stringify(facts));
  });
}
