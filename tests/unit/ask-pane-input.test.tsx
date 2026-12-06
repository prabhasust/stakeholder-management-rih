// @vitest-environment jsdom
// T014 (F-028 US1; FR-009, NFR-UX-10, US1-s9, US1-s10; T-PANE-05 component part, T-MSG-01 first part): the pane checks the
// question box itself and sends nothing for an empty or too-long question, and sends nothing for a second question while
// one is in flight (the first reply still arrives). Synthetic data only.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createAskClient } from "../../apps/web/src/features/ask/api/ask-client";
import { AskPaneProvider } from "../../apps/web/src/features/ask/AskPaneProvider";
import { QUESTION_LIMIT } from "../../apps/web/src/features/ask/ask-limits";
import { messageText } from "../../apps/web/src/features/ask/ask-messages";
import { AskButton } from "../../apps/web/src/features/ask/components/AskButton";
import { AskPane } from "../../apps/web/src/features/ask/components/AskPane";
import { createBffClient } from "../../apps/web/src/shared/api/bff-client";

afterEach(cleanup);

const SUGGESTION = "Synthetic suggested question?";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** A backend whose ask reply is held until the test lets it go; the suggestions answer at once. */
function heldBackend() {
  let release: (reply: Response) => void = () => undefined;
  const askCalls: Array<{ body: unknown; signal?: AbortSignal | null }> = [];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith("/suggested-questions")) return json({ questions: [SUGGESTION] });
    askCalls.push({ body: JSON.parse(String(init?.body)), signal: init?.signal });
    return new Promise<Response>((resolve) => { release = resolve; });
  });
  return { fetchMock, askCalls, release: (reply: Response) => release(reply) };
}

function openPane(fetchMock: ReturnType<typeof heldBackend>["fetchMock"]) {
  const bff = createBffClient({ getToken: async () => "synthetic-token-label", onRefused: () => undefined, fetchImpl: fetchMock as unknown as typeof fetch });
  render(
    <AskPaneProvider client={createAskClient(bff)}>
      <AskButton testId="header-ask" />
      <AskPane />
    </AskPaneProvider>,
  );
  fireEvent.click(screen.getByTestId("header-ask"));
}

const type = (text: string) => fireEvent.change(screen.getByTestId("ask-question"), { target: { value: text } });
const submit = () => fireEvent.click(screen.getByTestId("ask-submit"));

describe("T-MSG-01 the pane's own checks of the question box", () => {
  it("an empty question, or only spaces, sends nothing and shows MSG-QUESTION-EMPTY beside the box", () => {
    const { fetchMock, askCalls } = heldBackend();
    openPane(fetchMock);
    type("   ");
    submit();
    expect(askCalls).toHaveLength(0);
    const message = screen.getByTestId("ask-input-message");
    expect(message.getAttribute("data-message-id")).toBe("MSG-QUESTION-EMPTY");
    expect(message.textContent).toBe(messageText("MSG-QUESTION-EMPTY"));
    expect(screen.getByTestId("ask-question").getAttribute("aria-describedby")).toBe(message.id);
    expect(screen.queryByTestId("ask-ai-label")).toBeNull();
  });

  it("a question of 2,001 characters sends nothing and shows MSG-QUESTION-LENGTH; 2,000 is sent", async () => {
    const { fetchMock, askCalls } = heldBackend();
    openPane(fetchMock);
    type("q".repeat(QUESTION_LIMIT + 1));
    submit();
    expect(askCalls).toHaveLength(0);
    expect(screen.getByTestId("ask-input-message").getAttribute("data-message-id")).toBe("MSG-QUESTION-LENGTH");
    expect(screen.getByTestId("ask-input-message").textContent).toContain("2,000");
    type("q".repeat(QUESTION_LIMIT));
    submit();
    await waitFor(() => expect(askCalls).toHaveLength(1));
    expect(screen.queryByTestId("ask-input-message")).toBeNull();
  });

  it("typing again takes the message away", () => {
    const { fetchMock } = heldBackend();
    openPane(fetchMock);
    submit();
    expect(screen.getByTestId("ask-input-message")).toBeTruthy();
    type("A question");
    expect(screen.queryByTestId("ask-input-message")).toBeNull();
  });
});

describe("T-PANE-05 (component part) one question at a time", () => {
  it("a second ask while one is in flight sends nothing and shows MSG-ONE-AT-A-TIME; the first reply still arrives", async () => {
    const { fetchMock, askCalls, release } = heldBackend();
    openPane(fetchMock);
    await waitFor(() => expect(screen.getAllByTestId("ask-suggestion")).toHaveLength(1));
    type("First synthetic question?");
    submit();
    await waitFor(() => expect(askCalls).toHaveLength(1));
    expect(screen.getByTestId("ask-working")).toBeTruthy();
    expect((screen.getByTestId("ask-submit") as HTMLButtonElement).disabled).toBe(true);

    // The suggestion is still pressable: it must not send a second question.
    fireEvent.click(screen.getByTestId("ask-suggestion"));
    await waitFor(() => expect(screen.getByTestId("ask-input-message").getAttribute("data-message-id")).toBe("MSG-ONE-AT-A-TIME"));
    expect(askCalls).toHaveLength(1);

    await act(async () => { release(json({ outcome: "no_sources_found", requestId: randomUUID() })); });
    await waitFor(() => expect(screen.getByTestId("ask-message").getAttribute("data-message-id")).toBe("MSG-NO-SOURCES"));
    expect(screen.getAllByTestId("ask-exchange")).toHaveLength(1);
    expect(screen.queryByTestId("ask-working")).toBeNull();
  });

  it("a suggestion sends exactly its own text as the question", async () => {
    const { fetchMock, askCalls } = heldBackend();
    openPane(fetchMock);
    await waitFor(() => expect(screen.getAllByTestId("ask-suggestion")).toHaveLength(1));
    fireEvent.click(screen.getByTestId("ask-suggestion"));
    await waitFor(() => expect(askCalls).toHaveLength(1));
    expect(askCalls[0].body).toEqual({ question: SUGGESTION });
  });

  it("Ctrl+Enter asks and Enter alone does not", async () => {
    const { fetchMock, askCalls } = heldBackend();
    openPane(fetchMock);
    type("A synthetic question?");
    fireEvent.keyDown(screen.getByTestId("ask-question"), { key: "Enter" });
    expect(askCalls).toHaveLength(0);
    fireEvent.keyDown(screen.getByTestId("ask-question"), { key: "Enter", ctrlKey: true });
    await waitFor(() => expect(askCalls).toHaveLength(1));
  });
});
