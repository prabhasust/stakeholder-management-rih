// @vitest-environment jsdom
// F-051 T028 (FR-056, A-11): F-028's Ask pane wears the theme. Its parts are cards, each source is a chip, the one
// amber action in the pane is the send button, and the button that opens it is a secondary one. What the pane does and
// says is F-028's and is checked by F-028's own tests. The reply is the one recorded from the started system.
// Synthetic data only.
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { AskPaneProvider } from "../../apps/web/src/features/ask/AskPaneProvider";
import { AskButton } from "../../apps/web/src/features/ask/components/AskButton";
import { AskPane } from "../../apps/web/src/features/ask/components/AskPane";
import { createBffClient } from "../../apps/web/src/shared/api/bff-client";

const recorded = JSON.parse(readFileSync("tests/fixtures/ask-pane/recorded-replies.json", "utf8")) as {
  answered: { question: string; status: number; body: unknown };
};

afterEach(cleanup);

async function answeredPane() {
  // The suggestions door answers first with one suggestion, so the suggestions card is drawn too.
  const fetchImpl = (async (input: RequestInfo | URL) =>
    String(input).includes("suggested")
      ? new Response(JSON.stringify({ questions: ["A synthetic suggested question?"] }), { status: 200 })
      : new Response(JSON.stringify(recorded.answered.body), { status: recorded.answered.status })) as unknown as typeof fetch;
  const bff = createBffClient({ getToken: async () => "synthetic-token-label", onRefused: () => undefined, fetchImpl });
  render(
    <AskPaneProvider bff={bff}>
      <AskButton testId="header-ask" />
      <AskPane />
    </AskPaneProvider>,
  );
  fireEvent.click(screen.getByTestId("header-ask"));
  fireEvent.change(screen.getByTestId("ask-question"), { target: { value: recorded.answered.question } });
  fireEvent.click(screen.getByTestId("ask-submit"));
  await waitFor(() => expect(screen.getByTestId("ask-answer-text")).toBeTruthy());
}

describe("F-051 the themed Ask pane", () => {
  it("opens from a secondary button", async () => {
    await answeredPane();
    expect(screen.getByTestId("header-ask").classList).toContain("button-secondary");
  });

  it("has one primary button, the one that sends the question", async () => {
    await answeredPane();
    const primary = [...screen.getByTestId("ask-pane").querySelectorAll(".button-primary")];
    expect(primary).toEqual([screen.getByTestId("ask-submit")]);
  });

  it("puts the question box and each exchange on a card", async () => {
    await answeredPane();
    expect(screen.getByTestId("ask-question").closest(".theme-card")).not.toBeNull();
    expect(screen.getByTestId("ask-exchange").classList).toContain("theme-card");
  });

  it("draws every source as a chip", async () => {
    await answeredPane();
    const sources = screen.getAllByTestId("ask-source");
    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) expect(source.classList).toContain("ask-source-chip");
  });

  // The Home look (design-system.md 12.7, owner 24 Dec 2026): the pane is made of Home's panels.
  it("heads the suggestions and the question box with a panel band, in words the pane already had", async () => {
    await answeredPane();
    const titles = [...screen.getByTestId("ask-pane").querySelectorAll(".band-card .panel-band-title")];
    expect(titles.map((title) => title.textContent)).toEqual(["Suggested questions", "Your question"]);
    expect(screen.getByTestId("ask-suggestion").closest(".band-card")).not.toBeNull();
    expect(screen.getByTestId("ask-question").closest(".band-card")).not.toBeNull();
  });

  it("still names the question box and the list of suggestions for a screen reader", async () => {
    await answeredPane();
    expect(screen.getByLabelText("Your question", { selector: "textarea" })).toBe(screen.getByTestId("ask-question"));
    expect(screen.getByRole("list", { name: "Suggested questions" })).toBeTruthy();
  });

  it("sends with a compact button, as every button inside a panel is", async () => {
    await answeredPane();
    expect(screen.getByTestId("ask-submit").classList).toContain("button-compact");
  });
});
