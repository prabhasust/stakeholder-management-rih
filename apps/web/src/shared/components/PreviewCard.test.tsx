// @vitest-environment jsdom
// F-050 T025 part A (FR-016, FR-027, FR-048; UI-30; TS-13, TS-06 web part): the hover preview card. It opens after a 400 ms
// rest or on focus, asks for the card view once per opening, shows person or organisation facts with "Hidden" for a masked one,
// stays open while the pointer is over it, closes on Escape with focus kept on the link, sits below the link else above, is a
// dialog named by the record, does nothing on a touch screen, and says only the not-found words for a 404.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { samplePerson, styleGuideSample } from "../../../../../tests/support/style-guide-sample";
import { RECORD_NOT_FOUND } from "../design-messages";
import { RecordsProblem, type TrustFacts } from "../records/records-client";
import { InAppLink } from "./InAppLink";
// The card is its own chunk in the app (F-018). Loading it here lets it arrive at once under fake timers.
import "./PreviewPopover";
import { PreviewLoaderProvider, type PreviewData, type PreviewLoader } from "./preview-context";

const REST = 400;
const trust: TrustFacts = { whoCanSee: "People in the first team area can see this.", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };
const person = samplePerson(1);
const personData: PreviewData = {
  kind: "person", id: person.id, name: person.name, positionTitle: person.positionTitle, organisationName: styleGuideSample.organisations[0].name,
  status: { tone: "good", word: "Active" }, ownerName: "Yumi Rowntree", sensitivity: "general", trust, maskedFields: [],
};
const organisationData: PreviewData = {
  kind: "organisation", id: "org-1", name: styleGuideSample.organisations[0].name, organisationType: "Agency", parentName: "Halvern Coordination Office",
  status: { tone: "good", word: "Active" }, sensitivity: "general", trust, maskedFields: [],
};

// The link that opens a preview is its own chunk too (the first-load budget), so one link is drawn and its chunk awaited
// before the tests; after that every link draws at once.
beforeAll(async () => {
  render(<InAppLink path="/stakeholders/person/x" previewOf={{ kind: "person", id: "x" }}>Warm-up</InAppLink>);
  await act(async () => { await import("./PreviewLink"); });
  cleanup();
});
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function show(loader: PreviewLoader, kind: "person" | "organisation" = "person") {
  return render(
    <PreviewLoaderProvider value={loader}>
      <InAppLink path={`/stakeholders/${kind}/x`} previewOf={{ kind, id: "x" }}>{person.name}</InAppLink>
      <button type="button">Other control</button>
    </PreviewLoaderProvider>,
  );
}
const link = () => screen.getByRole("link", { name: person.name });
async function rest(milliseconds = REST) {
  await act(async () => { await vi.advanceTimersByTimeAsync(milliseconds); });
}

describe("PreviewCard opening", () => {
  it("fr_016 opens after the pointer rests 400 ms, not before, and asks once for the card view", async () => {
    const loader = vi.fn<PreviewLoader>().mockResolvedValue(personData);
    show(loader);
    fireEvent.mouseEnter(link());
    await rest(REST - 1);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(loader).not.toHaveBeenCalled();
    await rest(1);
    expect(screen.getByRole("dialog", { name: person.name })).toBeTruthy();
    expect(loader).toHaveBeenCalledOnce();
    expect(loader).toHaveBeenCalledWith("person", "x");
  });

  it("fr_016 opens at once on keyboard focus", async () => {
    show(vi.fn<PreviewLoader>().mockResolvedValue(personData));
    await act(async () => { link().focus(); });
    expect(screen.getByRole("dialog", { name: person.name })).toBeTruthy();
  });

  it("t06 a second hover in the same opening makes no second request; a new opening asks again", async () => {
    const loader = vi.fn<PreviewLoader>().mockResolvedValue(personData);
    show(loader);
    fireEvent.mouseEnter(link());
    await rest();
    fireEvent.mouseLeave(link());
    fireEvent.mouseEnter(link());
    await rest();
    expect(loader).toHaveBeenCalledOnce();
    fireEvent.keyDown(link(), { key: "Escape" });
    fireEvent.mouseEnter(link());
    await rest();
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("fr_016 on a touch screen with no hover nothing opens and the link is a plain link", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("hover: none"), addEventListener: () => undefined, removeEventListener: () => undefined }));
    const loader = vi.fn<PreviewLoader>().mockResolvedValue(personData);
    show(loader);
    fireEvent.mouseEnter(link());
    await rest();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(loader).not.toHaveBeenCalled();
    expect(link().getAttribute("href")).toBe("/stakeholders/person/x");
  });
});

describe("PreviewCard content", () => {
  it("fr_016 shows a person's avatar, name, position title, organisation, status, owner and the trust strip", async () => {
    show(vi.fn<PreviewLoader>().mockResolvedValue(personData));
    fireEvent.mouseEnter(link());
    await rest();
    const card = screen.getByRole("dialog");
    expect(card.querySelector('[data-testid="avatar"]')).not.toBeNull();
    for (const text of [person.name, person.positionTitle, personData.organisationName!, "Active", "Yumi Rowntree"]) expect(card.textContent).toContain(text);
    expect(screen.getByRole("region", { name: "About this record" })).toBeTruthy();
  });

  it("fr_016 shows an organisation's type icon, name, type, parent and status", async () => {
    show(vi.fn<PreviewLoader>().mockResolvedValue(organisationData), "organisation");
    fireEvent.mouseEnter(link());
    await rest();
    const card = screen.getByRole("dialog");
    expect(card.querySelector('[data-icon="directory"]')).not.toBeNull();
    for (const text of [organisationData.name!, "Agency", "Part of Halvern Coordination Office", "Active"]) expect(card.textContent).toContain(text);
  });

  it("fs_acc_05 shows 'Hidden' with a lock for a masked field and nothing of its value", async () => {
    show(vi.fn<PreviewLoader>().mockResolvedValue({ ...personData, positionTitle: null, maskedFields: ["positionTitle"] }));
    fireEvent.mouseEnter(link());
    await rest();
    const card = screen.getByRole("dialog");
    expect(card.textContent).toContain("Hidden");
    expect(card.querySelector('[data-icon="lock"]')).not.toBeNull();
    expect(card.textContent).not.toContain(person.positionTitle);
  });
});

describe("PreviewCard behaviour", () => {
  it("fr_027 stays open while the pointer is over the card, and closes once it leaves both", async () => {
    show(vi.fn<PreviewLoader>().mockResolvedValue(personData));
    fireEvent.mouseEnter(link());
    await rest();
    fireEvent.mouseLeave(link());
    fireEvent.mouseEnter(screen.getByRole("dialog"));
    await rest(1000);
    expect(screen.queryByRole("dialog")).not.toBeNull();
    fireEvent.mouseLeave(screen.getByRole("dialog"));
    await rest(1000);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("fr_027 Escape closes the card and focus stays on the link", async () => {
    show(vi.fn<PreviewLoader>().mockResolvedValue(personData));
    await act(async () => { link().focus(); });
    fireEvent.keyDown(link(), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(link());
  });

  it("fr_027 is a dialog named by the record, and the link points at it with aria-describedby", async () => {
    show(vi.fn<PreviewLoader>().mockResolvedValue(personData));
    fireEvent.mouseEnter(link());
    await rest();
    const card = screen.getByRole("dialog", { name: person.name });
    expect(card.getAttribute("aria-modal")).not.toBe("true");
    expect(link().getAttribute("aria-describedby")).toBe(card.id);
  });

  it("fr_027 sits below the link, and above it only when there is no room below", async () => {
    show(vi.fn<PreviewLoader>().mockResolvedValue(personData));
    fireEvent.mouseEnter(link());
    await rest();
    expect(screen.getByRole("dialog").getAttribute("data-placement")).toBe("below");
    cleanup();

    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(200);
    vi.stubGlobal("innerHeight", 700);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 640, bottom: 660, left: 0, right: 100, width: 100, height: 20, x: 0, y: 640, toJSON: () => ({}) });
    show(vi.fn<PreviewLoader>().mockResolvedValue(personData));
    fireEvent.mouseEnter(link());
    await rest();
    expect(screen.getByRole("dialog").getAttribute("data-placement")).toBe("above");
    vi.restoreAllMocks();
  });
});

describe("PreviewCard failures", () => {
  it("fr_048 a 404 shows exactly the not-found words and nothing else", async () => {
    show(vi.fn<PreviewLoader>().mockRejectedValue(new RecordsProblem("not_found")));
    fireEvent.mouseEnter(link());
    await rest();
    expect(screen.getByRole("dialog").textContent).toBe(RECORD_NOT_FOUND);
  });

  it("fr_048 another failure shows the error state, and the page keeps working", async () => {
    const other = vi.fn();
    render(
      <PreviewLoaderProvider value={vi.fn<PreviewLoader>().mockRejectedValue(new RecordsProblem("unavailable"))}>
        <InAppLink path="/x" previewOf={{ kind: "person", id: "x" }}>{person.name}</InAppLink>
        <button type="button" onClick={other}>Other control</button>
      </PreviewLoaderProvider>,
    );
    fireEvent.mouseEnter(link());
    await rest();
    expect(screen.getByRole("alert")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Other control" }));
    expect(other).toHaveBeenCalledOnce();
  });
});
