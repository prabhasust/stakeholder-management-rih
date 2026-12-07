// T022 (F-028 US4; FR-017, FS-ASK-05, NFR-UX-02, NFR-UX-06; T-TEAMS-01): the Ask pane in the Teams tab form (`host=teams`)
// gives the same result as in the browser: same answer text, AI label, sources and messages, and the same heading name
// and icon. No Teams client is used (a real client is a person's sandbox run, F-018). Synthetic data only.
//
// The ten questions are the ones the answer key marks for T-TEAMS-01, read from the key's seed, never typed here.
import { expect, test, type Page } from "@playwright/test";
import { assistantKey, questionById } from "../helpers/assistant-key";
import { signInAsAsker } from "./ask-pane-support";

const TEAMS_QUESTION_IDS = assistantKey().entries
  .filter((entry) => entry.connectorTests.some((connectorTest) => connectorTest.testId === "T-TEAMS-01"))
  .map((entry) => entry.seedItemId);

/** What a person reads in the newest exchange: the parts that must be equal in both forms. */
async function whatTheUserReads(page: Page) {
  const exchange = page.getByTestId("ask-exchange").last();
  return {
    answer: await exchange.getByTestId("ask-answer-text").allInnerTexts(),
    aiLabel: await exchange.getByTestId("ask-ai-label").allInnerTexts(),
    sources: await exchange.getByTestId("ask-source").allInnerTexts(),
    message: await exchange.getByTestId("ask-message").allInnerTexts(),
  };
}

async function askAll(page: Page, openButtonTestId: string): Promise<unknown[]> {
  await page.getByTestId(openButtonTestId).click();
  await expect(page.getByTestId("ask-pane")).toBeVisible();
  const reads: unknown[] = [];
  for (const questionId of TEAMS_QUESTION_IDS) {
    await page.getByTestId("ask-question").fill(questionById(questionId).question);
    await page.getByTestId("ask-submit").click();
    await expect(page.getByTestId("ask-working")).toHaveCount(0);
    reads.push(await whatTheUserReads(page));
  }
  return reads;
}

test("the answer key marks ten questions for the Teams comparison", () => {
  expect(TEAMS_QUESTION_IDS).toHaveLength(10);
});

for (const width of [1280, 375]) {
  test(`at ${width} px the Teams form gives the same replies, name and icon as the browser form`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const askButton = width >= 768 ? "header-ask" : "bottom-bar-ask";

    await signInAsAsker(page);
    const heading = page.locator("#ask-pane-heading");
    const inBrowser = await askAll(page, askButton);
    await expect(heading).toBeVisible();
    const browserHeading = { text: await heading.innerText(), icon: await heading.locator("[data-icon]").getAttribute("data-icon") };

    // Teams opens the tab at the same address with `host=teams`; the sign-in is kept, the pane starts empty (DEC-F028-05).
    await page.goto("/?host=teams");
    await expect(page.getByTestId("teams-bar")).toBeVisible();
    const teamsButton = width >= 768 ? "teams-bar-ask" : "bottom-bar-ask";
    const inTeams = await askAll(page, teamsButton);
    const teamsHeading = { text: await heading.innerText(), icon: await heading.locator("[data-icon]").getAttribute("data-icon") };
    expect(teamsHeading.icon).toBeTruthy();

    expect(inTeams).toEqual(inBrowser);
    expect(teamsHeading).toEqual(browserHeading);
  });
}

// The framing from another origin is F-010's `shell-headers.spec.ts` (T089), run against the same page; this checks the header the pane's page carries.
test("the page that holds the pane lists only Teams hosts in frame-ancestors, with no wildcard", async ({ request }) => {
  const reply = await request.get("/");
  const policy = reply.headers()["content-security-policy"] ?? "";
  const directive = policy.split(";").map((part) => part.trim()).find((part) => part.startsWith("frame-ancestors"));
  expect(directive).toBeDefined();
  const sources = (directive as string).split(/\s+/).slice(1);
  expect(sources.length).toBeGreaterThan(0);
  expect(sources).not.toContain("*");
  for (const source of sources) expect(source).toMatch(/teams|office|microsoft/i);
});

test("the web app has no Teams library and builds no bot", async () => {
  const { readFileSync } = await import("node:fs");
  const dependencies = Object.keys(JSON.parse(readFileSync("package.json", "utf8")).dependencies ?? {});
  expect(dependencies.filter((name) => /teams|botbuilder|botframework/i.test(name))).toEqual([]);
});
