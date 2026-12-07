// @vitest-environment jsdom
// T014 (F-028 US1; FR-008, NFR-ARC-01, US1-s5; T-MEM-02 component part, DEC-F028-05): the pane keeps its exchanges in
// memory only. Closing, signing out and ending the session clear it and abort the request in flight; a reply that
// arrives after that is dropped. Nothing is written to browser storage, a cookie or the address. Synthetic data only.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AskPaneProvider } from "../../apps/web/src/features/ask/AskPaneProvider";
import { useAskPane } from "../../apps/web/src/features/ask/useAskPane";
import { AskButton } from "../../apps/web/src/features/ask/components/AskButton";
import { AskPane } from "../../apps/web/src/features/ask/components/AskPane";
import { createBffClient } from "../../apps/web/src/shared/api/bff-client";

afterEach(cleanup);

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const ANSWERED = { outcome: "answered", requestId: randomUUID(), aiGenerated: true, answerText: "Synthetic answer text.", sources: [{ kind: "record", table: "interaction", recordId: randomUUID(), title: "Synthetic source", link: "/records/interaction/x" }] };

/** A backend whose ask reply is held; the abort signal of the request is kept so a test can read it. */
function backend() {
  let release: (reply: Response) => void = () => undefined;
  const signals: Array<AbortSignal | null | undefined> = [];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith("/suggested-questions")) return json({ questions: [] });
    signals.push(init?.signal);
    return new Promise<Response>((resolve, reject) => {
      release = resolve;
      init?.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
    });
  });
  return { fetchMock, signals, release: (reply: Response) => release(reply) };
}

let resetFromOutside: () => void = () => undefined;
function Spy() {
  resetFromOutside = useAskPane().resetAskPane;
  return null;
}

function openPane(fetchMock: ReturnType<typeof backend>["fetchMock"]) {
  const bff = createBffClient({ getToken: async () => "synthetic-token-label", onRefused: () => undefined, fetchImpl: fetchMock as unknown as typeof fetch });
  render(
    <AskPaneProvider bff={bff}>
      <AskButton testId="header-ask" />
      <AskPane />
      <Spy />
    </AskPaneProvider>,
  );
  fireEvent.click(screen.getByTestId("header-ask"));
}

const ask = (text: string) => {
  fireEvent.change(screen.getByTestId("ask-question"), { target: { value: text } });
  fireEvent.click(screen.getByTestId("ask-submit"));
};

describe("T-MEM-02 (component part) a reply after the session ended is dropped", () => {
  it("resetAskPane aborts the request in flight, empties the pane, and the late reply never appears", async () => {
    const { fetchMock, signals, release } = backend();
    openPane(fetchMock);
    ask("Synthetic question?");
    await waitFor(() => expect(signals).toHaveLength(1));
    expect(signals[0]?.aborted).toBe(false);

    act(() => resetFromOutside());
    expect(signals[0]?.aborted).toBe(true);
    expect(screen.queryAllByTestId("ask-exchange")).toHaveLength(0);
    expect(screen.queryByTestId("ask-working")).toBeNull();

    await act(async () => { release(json(ANSWERED)); });
    expect(screen.queryByTestId("ask-answer-text")).toBeNull();
    expect(screen.queryAllByTestId("ask-exchange")).toHaveLength(0);
  });

  it("Close aborts the request, clears the exchanges, and opening again shows the pane empty", async () => {
    const { fetchMock, signals, release } = backend();
    openPane(fetchMock);
    ask("Synthetic question?");
    await waitFor(() => expect(signals).toHaveLength(1));
    fireEvent.click(screen.getByTestId("ask-close"));
    expect(screen.queryByTestId("ask-pane")).toBeNull();
    expect(signals[0]?.aborted).toBe(true);
    await act(async () => { release(json(ANSWERED)); });
    fireEvent.click(screen.getByTestId("header-ask"));
    expect(screen.getByTestId("ask-pane")).toBeTruthy();
    expect(screen.queryAllByTestId("ask-exchange")).toHaveLength(0);
    expect(screen.queryByTestId("ask-answer-text")).toBeNull();
  });

  it("the Ask button says the pane is open while it is open (aria-expanded true), and closed after Close", () => {
    const { fetchMock } = backend();
    openPane(fetchMock);
    expect(screen.getByTestId("header-ask").getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(screen.getByTestId("ask-close"));
    expect(screen.getByTestId("header-ask").getAttribute("aria-expanded")).toBe("false");
  });

  it("Esc inside the pane closes and clears it", async () => {
    const { fetchMock } = backend();
    openPane(fetchMock);
    fireEvent.keyDown(screen.getByTestId("ask-question"), { key: "Escape" });
    expect(screen.queryByTestId("ask-pane")).toBeNull();
    expect(screen.getByTestId("header-ask").getAttribute("aria-expanded")).toBe("false");
  });

  it("a question asked after a reset is answered; only the earlier session's reply is dropped", async () => {
    const { fetchMock, signals, release } = backend();
    openPane(fetchMock);
    ask("First question?");
    await waitFor(() => expect(signals).toHaveLength(1));
    act(() => resetFromOutside());
    ask("Second question?");
    await waitFor(() => expect(signals).toHaveLength(2));
    await act(async () => { release(json(ANSWERED)); });
    await waitFor(() => expect(screen.getByTestId("ask-answer-text").textContent).toBe("Synthetic answer text."));
    expect(screen.getAllByTestId("ask-exchange")).toHaveLength(1);
    expect(screen.getByTestId("ask-exchange-question").textContent).toBe("Second question?");
  });
});

describe("T-MEM-01 (component part) nothing is written to the browser", () => {
  it("after an exchange no question or answer is in localStorage, sessionStorage, a cookie or the address", async () => {
    const { fetchMock, release } = backend();
    const before = window.location.href;
    openPane(fetchMock);
    ask("Synthetic private question?");
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith("/questions"))).toBe(true));
    await act(async () => { release(json(ANSWERED)); });
    await waitFor(() => expect(screen.getByTestId("ask-answer-text")).toBeTruthy());
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(document.cookie).toBe("");
    expect(window.location.href).toBe(before);
  });
});
