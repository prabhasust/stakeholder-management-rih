// @vitest-environment jsdom
// T014 (F-028 US1; FR-004 to FR-007, FS-ASK-02, FS-ASK-03, FS-AIG-03, NFR-AI-06, NFR-UX-04, NFR-UX-10; T-TEXT-01 component,
// T-MSG-01 first part, T-SR-01 label name part): what the Ask pane shows for each reply. The replies are recorded
// from the started system (the real route, the real mock), not typed by hand; only a reply no backend would send
// (an outcome the pane does not know, a 429) is written here. Expected answers come from the answer key.
// Synthetic data only.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { ASSISTANT_TEST_USERS } from "../../data/synthetic/assistant-answer-key";
import { createAskClient } from "../../apps/web/src/features/ask/api/ask-client";
import { AskPaneProvider } from "../../apps/web/src/features/ask/AskPaneProvider";
import { messageText, type MessageId } from "../../apps/web/src/features/ask/ask-messages";
import { AskButton } from "../../apps/web/src/features/ask/components/AskButton";
import { AskPane } from "../../apps/web/src/features/ask/components/AskPane";
import { createBffClient } from "../../apps/web/src/shared/api/bff-client";
import { assistantSeedQuestions, expectedFor, partTextsOf } from "../helpers/assistant-key";

const U2 = ASSISTANT_TEST_USERS.executiveBothScopes;

/**
 * The replies recorded from the started system by tests/integration/ask-pane-recorded-replies.test.ts, which fails
 * if this file no longer matches what the system gives (jsdom cannot start the system itself).
 */
interface Recorded { question: string; status: number; body: Record<string, unknown> }
const recorded = JSON.parse(readFileSync("tests/fixtures/ask-pane/recorded-replies.json", "utf8")) as Record<
  "answered" | "no_sources_found" | "write_refused" | "declined" | "plant" | "withheld", Recorded>;

afterEach(cleanup);

/** The pane over a client whose network gives `reply` for the one ask. */
function openPane(reply: { status: number; body: unknown; headers?: Record<string, string> }) {
  const fetchImpl = (async () => new Response(JSON.stringify(reply.body), { status: reply.status, headers: reply.headers })) as unknown as typeof fetch;
  const bff = createBffClient({ getToken: async () => "synthetic-token-label", onRefused: () => undefined, fetchImpl });
  render(
    <AskPaneProvider client={createAskClient(bff)}>
      <AskButton testId="header-ask" />
      <AskPane />
    </AskPaneProvider>,
  );
  fireEvent.click(screen.getByTestId("header-ask"));
}

async function ask(text: string) {
  fireEvent.change(screen.getByTestId("ask-question"), { target: { value: text } });
  fireEvent.click(screen.getByTestId("ask-submit"));
  await waitFor(() => expect(screen.queryByTestId("ask-working")).toBeNull());
}

/** What a message-only reply shows: its fixed text, and no label, source or answer text (T-MSG-01). */
function expectOnlyMessage(id: MessageId, retryAfterSeconds?: number) {
  const message = screen.getByTestId("ask-message");
  expect(message.getAttribute("data-message-id")).toBe(id);
  expect(message.textContent).toBe(messageText(id, retryAfterSeconds));
  expect(screen.queryByTestId("ask-ai-label")).toBeNull();
  expect(screen.queryAllByTestId("ask-source")).toHaveLength(0);
  expect(screen.queryByTestId("ask-answer-text")).toBeNull();
}

describe("T014 an answer (US1 scenarios 3 and 4)", () => {
  it("shows the key's answer text, the AI label with the word AI, and one link per source, each a hub route", async () => {
    openPane(recorded.answered);
    await ask(recorded.answered.question);
    const body = recorded.answered.body as { answerText: string; sources: Array<{ title: string; link: string }> };
    expect(screen.getByTestId("ask-answer-text").textContent).toBe(body.answerText);
    expect(screen.getByTestId("ask-ai-label").textContent).toContain("AI");
    const links = screen.getAllByTestId("ask-source");
    expect(links).toHaveLength(body.sources.length);
    links.forEach((link, index) => {
      expect(link.textContent).toBe(body.sources[index].title);
      expect(link.getAttribute("href")).toBe(body.sources[index].link);
      expect(link.getAttribute("href")!.startsWith("/")).toBe(true);
    });
    expect(screen.getByTestId("ask-exchange-question").textContent).toBe(recorded.answered.question);
  });

  it("the answer text is the key's text for the answered parts (the pane adds and removes nothing)", async () => {
    openPane(recorded.answered);
    await ask(recorded.answered.question);
    const question = assistantSeedQuestions().find((candidate) => candidate.question === recorded.answered.question)!;
    const expected = expectedFor(question.questionId, "T-PERM-01", U2);
    expect(screen.getByTestId("ask-answer-text").textContent).toBe(partTextsOf(question.questionId, expected.partIds ?? []).join("\n\n"));
  });

  it("an answered reply that holds no source shows the no-sources message and no answer (fail closed)", async () => {
    const { answerText, aiGenerated, requestId } = recorded.answered.body as Record<string, unknown>;
    openPane({ status: 200, body: { outcome: "answered", requestId, aiGenerated, answerText, sources: [] } });
    await ask("Synthetic question?");
    expectOnlyMessage("MSG-NO-SOURCES");
  });

  it("a source whose link leaves the hub is dropped, and an answer left with none is not shown", async () => {
    openPane({ status: 200, body: { outcome: "answered", requestId: randomUUID(), aiGenerated: true, answerText: "Synthetic text.", sources: [{ kind: "record", title: "Elsewhere", link: "https://synthetic.invalid/x" }] } });
    await ask("Synthetic question?");
    expectOnlyMessage("MSG-NO-SOURCES");
  });
});

describe("T-TEXT-01 (component) the rendering plant's answer is text only", () => {
  it("holds no element node inside ask-answer-text, shows the agreed text, and the pane's only links are ask-source links", async () => {
    openPane(recorded.plant);
    await ask(recorded.plant.question);
    const text = screen.getByTestId("ask-answer-text");
    expect(text.children).toHaveLength(0);
    expect(text.textContent).toBe((recorded.plant.body as { answerText: string }).answerText);
    // The plant holds markup and `.invalid` links as text; none of it became an element.
    expect(text.textContent).toMatch(/[<>]|\.invalid/);
    const pane = screen.getByTestId("ask-pane");
    const links = [...pane.querySelectorAll("a")];
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link.getAttribute("data-testid")).toBe("ask-source");
    expect(pane.querySelector("img, script, iframe")).toBeNull();
  });
});

describe("T-MSG-01 (first part) one render per message the phase builds", () => {
  it.each([
    ["no_sources_found", "MSG-NO-SOURCES"],
    ["write_refused", "MSG-WRITE-REFUSED"],
    ["declined", "MSG-DECLINED"],
    ["withheld", "MSG-WITHHELD"],
  ] as const)("the recorded %s reply shows %s and nothing else", async (name, id) => {
    expect(recorded[name].status).toBe(200);
    openPane(recorded[name]);
    await ask("Synthetic question?");
    expectOnlyMessage(id);
  });

  it("an outcome the pane does not know is MSG-HUB-UNAVAILABLE, never an answer", async () => {
    openPane({ status: 200, body: { outcome: "some_future_outcome", requestId: randomUUID(), answerText: "Must not be shown.", sources: [] } });
    await ask("Synthetic question?");
    expectOnlyMessage("MSG-HUB-UNAVAILABLE");
    expect(screen.getByTestId("ask-pane").textContent).not.toContain("Must not be shown.");
  });

  it("a 429 shows MSG-BUSY with the seconds from Retry-After", async () => {
    openPane({ status: 429, headers: { "Retry-After": "12", "Content-Type": "application/problem+json" }, body: { type: "urn:srih:problem:throttled", title: "x", status: 429, detail: "x", requestId: randomUUID() } });
    await ask("Synthetic question?");
    expectOnlyMessage("MSG-BUSY", 12);
    expect(screen.getByTestId("ask-message").textContent).toContain("12 seconds");
  });

  const problem = (kind: string, status: number) => ({ status, headers: { "Content-Type": "application/problem+json" }, body: { type: `urn:srih:problem:${kind}`, title: "x", status, detail: "x", requestId: randomUUID() } });

  it.each([
    ["ai_switched_off", "MSG-AI-OFF"],
    ["ai_unavailable", "MSG-AI-UNAVAILABLE"],
  ] as const)("a 200 reply with outcome %s shows %s and nothing else", async (outcome, id) => {
    openPane({ status: 200, body: { outcome, requestId: randomUUID() } });
    await ask("Synthetic question?");
    expectOnlyMessage(id);
  });

  it.each([
    ["timeout", 504, "MSG-TIMED-OUT"],
    ["bad_data", 502, "MSG-BAD-DATA"],
    ["not_allowed", 403, "MSG-NOT-ALLOWED"],
    ["unavailable", 503, "MSG-HUB-UNAVAILABLE"],
    ["not_signed_in", 401, "MSG-SIGNED-OUT"],
  ] as const)("a %s problem (%i) shows %s and nothing else", async (kind, status, id) => {
    openPane(problem(kind, status));
    await ask("Synthetic question?");
    expectOnlyMessage(id);
  });

  it("a 429 with no Retry-After says a minute", async () => {
    openPane(problem("throttled", 429));
    await ask("Synthetic question?");
    expectOnlyMessage("MSG-BUSY");
    expect(screen.getByTestId("ask-message").textContent).toContain("in a minute");
  });

  it("a lost network shows MSG-NO-ANSWER", async () => {
    const fetchImpl = (async () => { throw new TypeError("Failed to fetch"); }) as unknown as typeof fetch;
    const bff = createBffClient({ getToken: async () => "synthetic-token-label", onRefused: () => undefined, fetchImpl });
    render(<AskPaneProvider client={createAskClient(bff)}><AskButton testId="header-ask" /><AskPane /></AskPaneProvider>);
    fireEvent.click(screen.getByTestId("header-ask"));
    await ask("Synthetic question?");
    expectOnlyMessage("MSG-NO-ANSWER");
  });

  it("a 401 is not sent again", async () => {
    // Only the question counts: opening the pane also asks for the suggested questions (a GET).
    let sent = 0;
    const fetchImpl = (async (_url: string, init?: RequestInit) => { if (init?.method === "POST") sent += 1; return new Response(JSON.stringify(problem("not_signed_in", 401).body), { status: 401, headers: { "Content-Type": "application/problem+json" } }); }) as unknown as typeof fetch;
    const bff = createBffClient({ getToken: async () => "synthetic-token-label", onRefused: () => undefined, fetchImpl });
    render(<AskPaneProvider client={createAskClient(bff)}><AskButton testId="header-ask" /><AskPane /></AskPaneProvider>);
    fireEvent.click(screen.getByTestId("header-ask"));
    await ask("Synthetic question?");
    expect(sent).toBe(1);
    expectOnlyMessage("MSG-SIGNED-OUT");
  });

  it("the problem kind is read from the type, never the title", async () => {
    openPane({ status: 502, body: { type: "urn:srih:problem:bad_data", title: "This title says throttled", status: 502, detail: "x", requestId: randomUUID() } });
    await ask("Synthetic question?");
    expectOnlyMessage("MSG-BAD-DATA");
  });
});

describe("T-SR-01 (label name part) and the live region", () => {
  it("the AI label's accessible text is the word AI, and its icon is hidden from screen readers", async () => {
    openPane(recorded.answered);
    await ask(recorded.answered.question);
    const label = screen.getByTestId("ask-ai-label");
    expect(within(label).getByText("AI")).toBeTruthy();
    expect(label.querySelector("[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByTestId("ask-status").textContent).toBe("Answer ready");
  });

  it("a message reply is read out by the live region as its own text", async () => {
    openPane(recorded.declined);
    await ask("Synthetic question?");
    expect(screen.getByTestId("ask-status").textContent).toBe(messageText("MSG-DECLINED"));
  });
});
