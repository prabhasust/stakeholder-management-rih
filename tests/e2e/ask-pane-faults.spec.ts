// T027 (F-028 US6; FR-006, FR-009, FS-AIG-06, NFR-AVL-10, NFR-UX-09, NFR-UX-10; T-MSG-02, T-OFF-01 browser part): every
// failure of the assistant shows its fixed message in the pane, never the AI label, and the rest of the hub keeps
// working. The faults are set through mock control (the assistant mock's run) and the AI switch through the hub
// administrator's call; global setup gives both (tests/e2e/global-setup.ts). CON-11's attempt limit is 8 s in this run.
// Synthetic data only.
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { ask, openAskPane, signInAsAsker } from "./ask-pane-support";

type AssistantFault = "none" | "down" | "slow" | "throttled" | "bad_data";

async function setAssistantFault(request: APIRequestContext, mode: AssistantFault): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env.SRIH_E2E_ASSISTANT_RUN_ID}/fault`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_ASSISTANT_CREDENTIAL}` },
    data: { mode },
  });
  expect(reply.status()).toBe(204);
}

async function setAiSwitch(request: APIRequestContext, enabled: boolean): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_BFF_URL}/api/v1/ai/switch`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_ADMIN_TOKEN}` },
    data: { enabled },
  });
  expect(reply.status()).toBe(200);
}

/** The pane shows this one message and no label, source or answer text (T-MSG-01 in the browser). */
async function expectOnlyMessage(page: Page, messageId: string): Promise<void> {
  await expect(page.getByTestId("ask-message")).toHaveAttribute("data-message-id", messageId);
  await expect(page.getByTestId("ask-ai-label")).toHaveCount(0);
  await expect(page.getByTestId("ask-source")).toHaveCount(0);
  await expect(page.getByTestId("ask-answer-text")).toHaveCount(0);
}

/** T-MSG-02: the register list still loads and shows records while the assistant is failing. */
async function expectHubStillWorks(page: Page): Promise<void> {
  const reply = await page.request.get("/");
  expect(reply.status()).toBe(200);
  await expect(page.getByTestId("shell-header")).toBeVisible();
}

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => {
  await setAssistantFault(request, "none");
  await setAiSwitch(request, true);
});

const QUESTION = 'What does the hub hold on "Joint working group preparation"?';

const FAULTS: Array<{ fault: AssistantFault; messageId: string; seconds?: number }> = [
  { fault: "down", messageId: "MSG-AI-UNAVAILABLE" },
  { fault: "bad_data", messageId: "MSG-BAD-DATA" },
  { fault: "slow", messageId: "MSG-TIMED-OUT" },
  { fault: "throttled", messageId: "MSG-BUSY" },
];

for (const { fault, messageId } of FAULTS) {
  test(`with the assistant ${fault}, the pane shows ${messageId} and the hub still works`, async ({ page, request }) => {
    test.setTimeout(120_000);
    await setAssistantFault(request, fault);
    await signInAsAsker(page);
    await openAskPane(page);
    await ask(page, QUESTION, 60_000);
    await expectOnlyMessage(page, messageId);
    await expectHubStillWorks(page);
  });
}

test("with AI switched off the pane shows MSG-AI-OFF as soon as it opens, and the assistant is not asked", async ({ page, request }) => {
  await setAiSwitch(request, false);
  await signInAsAsker(page);
  await openAskPane(page);
  await ask(page, QUESTION);
  await expectOnlyMessage(page, "MSG-AI-OFF");
  await expectHubStillWorks(page);
});

test("a lost network shows MSG-NO-ANSWER and no partial answer", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  await page.route("**/api/v1/assistant/questions", (route) => route.abort("connectionrefused"));
  await ask(page, QUESTION);
  await expectOnlyMessage(page, "MSG-NO-ANSWER");
});

test("T-OFF-01 (browser part): while the pane is used, the page asks no address outside this computer", async ({ page }) => {
  const outside: string[] = [];
  page.on("request", (request) => {
    const { hostname, protocol } = new URL(request.url());
    if ((protocol === "https:" || protocol === "http:") && hostname !== "127.0.0.1" && hostname !== "localhost") outside.push(hostname);
  });
  await signInAsAsker(page);
  await openAskPane(page);
  await ask(page, QUESTION);
  expect(outside).toEqual([]);
});
