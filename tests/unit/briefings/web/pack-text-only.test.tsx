// @vitest-environment jsdom
// F-030 T030 (T-UI-02; invariant 1 of the page contract): text is drawn as text. A line holding markup and link-like words shows
// those characters, creates no element and no link; the only links are a source's Open source, and a source with no page has none.
// One line of a recorded reply is changed to hold the markup (the key holds no such line); the rest is as the system gave it.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PackPage } from "../../../../apps/web/src/features/briefings/PackPage";
import { fakeClient, recordedReplies } from "../../../support/briefing-web";

afterEach(cleanup);
const MARKUP = `<img src=x onerror="alert(1)"> <a href="https://elsewhere.example/page">link</a> [text](https://elsewhere.example)`;

async function shown() {
  const pack = recordedReplies().rich;
  const changed = { ...pack, sections: pack.sections.map((section, at) => at === pack.sections.findIndex((one) => one.lines.length > 0)
    ? { ...section, lines: section.lines.map((line, index) => (index === 0 ? { ...line, text: MARKUP } : line)) } : section) };
  render(<PackPage client={fakeClient(changed).client} subject={{ kind: "person", id: "00000000-0000-4000-8000-000000000001" }} roles={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "Generate" }));
  await screen.findByTestId("briefing-document");
  return changed;
}

describe("T-UI-02 a line is shown as characters", () => {
  it("nfr_ux_09 the markup is on the page as text, with no image and no link made from it", async () => {
    await shown();
    const document = screen.getByTestId("briefing-document");
    expect(document.textContent).toContain(`<img src=x onerror="alert(1)">`);
    expect(document.querySelectorAll("img")).toHaveLength(0);
    expect(document.querySelectorAll("a[href*='elsewhere']")).toHaveLength(0);
  });

  it("nfr_ux_09 the document holds no link at all; a source's Open source is in the side panel and goes to its page", async () => {
    const pack = await shown();
    const document = screen.getByTestId("briefing-document");
    expect(document.querySelectorAll("a")).toHaveLength(0);
    // Below 1200 pixels (jsdom has no width) the side panel opens from the Evidence button.
    fireEvent.click(screen.getByRole("button", { name: "Evidence" }));
    const withPage = pack.sections.flatMap((section) => section.lines.flatMap((line) => line.citations)).find((citation) => citation.link !== undefined && !citation.noPageYet);
    const withoutPage = pack.sections.flatMap((section) => section.lines.flatMap((line) => line.citations)).find((citation) => citation.noPageYet);
    if (withPage !== undefined) {
      fireEvent.click(screen.getAllByRole("button", { name: `Source ${withPage.number}: ${withPage.title}` })[0]);
      expect(screen.getByRole("link", { name: `Open source: ${withPage.title}` }).getAttribute("href")).toBe(withPage.link);
    }
    if (withoutPage !== undefined) {
      fireEvent.click(screen.getAllByRole("button", { name: `Source ${withoutPage.number}: ${withoutPage.title}` })[0]);
      expect(screen.getByText("No page yet")).toBeTruthy();
      expect(screen.queryByRole("link", { name: `Open source: ${withoutPage.title}` })).toBeNull();
    }
    expect(withPage ?? withoutPage, "the recorded pack holds a citation").toBeDefined();
  });
});
