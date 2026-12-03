// @vitest-environment jsdom
// T077 (F-010 FR-015, FR-016): the two shared pieces every page uses to say what happened and what to do. Each shows its
// message as one paragraph and exactly one action.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EmptyState } from "../../../../apps/web/src/shared/shell/EmptyState";
import { PageMessage } from "../../../../apps/web/src/shared/shell/PageMessage";

afterEach(cleanup);

const text = "There is nothing here yet. Go to a page in the menu.";

describe.each([
  ["EmptyState", EmptyState, "empty-state"],
  ["PageMessage", PageMessage, "page-message"],
] as const)("%s", (_name, Component, testId) => {
  it("shows the message as one paragraph, as text", () => {
    render(<Component text={text} action={<a href="/">Go to Home</a>} />);
    const paragraphs = document.querySelectorAll("p");
    expect(paragraphs).toHaveLength(1);
    expect(screen.getByTestId(testId).textContent).toBe(text);
  });

  it("shows exactly one action, marked as the message action", () => {
    render(<Component text={text} action={<button type="button">Try again</button>} />);
    const actions = document.querySelectorAll("a, button");
    expect(actions).toHaveLength(1);
    expect(actions[0].closest("[data-testid='message-action']")).not.toBeNull();
  });

  it("shows markup in the text as text, creating no element", () => {
    render(<Component text={"<img src=x onerror=alert(1)>"} action={<a href="/">Go to Home</a>} />);
    expect(document.querySelector("img")).toBeNull();
  });
});
