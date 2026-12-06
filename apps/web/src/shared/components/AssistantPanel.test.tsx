// @vitest-environment jsdom
// F-050 T022 (FR-060; UI-28; TS-11; NFR-AI-06; G3 condition 6d): the assistant column. Suggested questions as chips, each answer
// a card with the AI label and a source link, next actions as chips that open a draft and send or save nothing, and the
// two exact states. The panel takes data by props and makes no call of its own.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AssistantPanel } from "./AssistantPanel";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const answer = {
  question: "When did we last meet?",
  text: "The last meeting was on 27 Nov 2026.",
  sources: [{ path: "/interactions/SG-FED-001", name: "Meeting on 27 Nov 2026" }],
};

describe("AssistantPanel", () => {
  it("fr_060 says exactly 'Ask a question to get started.' before any question", () => {
    render(<AssistantPanel state="empty" questions={["When did we last meet?"]} />);
    expect(screen.getByText("Ask a question to get started.")).toBeTruthy();
  });

  it("fr_060 shows suggested questions as chips and tells the page which one was chosen", () => {
    const onAsk = vi.fn();
    render(<AssistantPanel state="empty" questions={["When did we last meet?", "What is open?"]} onAsk={onAsk} />);
    fireEvent.click(screen.getByRole("button", { name: "What is open?" }));
    expect(onAsk).toHaveBeenCalledWith("What is open?");
  });

  it("fr_060 says exactly the unavailable words, and the rest of the page keeps working", () => {
    const other = vi.fn();
    render(<><AssistantPanel state="unavailable" /><button type="button" onClick={other}>Save note</button></>);
    expect(screen.getByText("The assistant is not available right now. You can keep working. Try again later.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    expect(other).toHaveBeenCalledOnce();
  });

  it("fr_060 shows each answer as a card with the AI label and at least one source link", () => {
    render(<AssistantPanel state="ready" answers={[answer]} />);
    const card = screen.getByTestId("assistant-answer");
    expect(within(card).getByText("AI")).toBeTruthy();
    expect(within(card).getByText(answer.text)).toBeTruthy();
    expect(within(card).getAllByRole("link", { name: /Open source: Meeting on 27 Nov 2026/ }).length).toBeGreaterThanOrEqual(1);
  });

  it("fr_060 does not show an answer that has no source", () => {
    render(<AssistantPanel state="ready" answers={[{ ...answer, sources: [] }]} />);
    expect(screen.queryByTestId("assistant-answer")).toBeNull();
  });

  it("fr_060 a next-action chip opens a draft and saves and sends nothing", () => {
    const spy = vi.fn();
    vi.stubGlobal("fetch", spy);
    const openDraft = vi.fn();
    render(<AssistantPanel state="ready" answers={[answer]} nextActions={[{ label: "Draft a follow-up note", openDraft }]} />);
    fireEvent.click(screen.getByRole("button", { name: "Draft a follow-up note" }));
    expect(openDraft).toHaveBeenCalledOnce();
    expect(spy).not.toHaveBeenCalled();
  });
});
