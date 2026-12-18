// @vitest-environment jsdom
// F-016 T029 (web part; TS-21, TS-22; FR-023, FR-024, NFR-UX-10, UI-06, UI-07 M-10 to M-13): the "View source" panel and the
// source choice on the form, with the client stubbed.
// - "View source" opens a panel with the header the door gave and says each other outcome in the words of M-10 to M-13.
// - The panel opens and closes by keyboard, and Escape puts focus back on the button.
// - A link is offered only when it is https, and it opens in a new window without passing the page on.
// - The chooser offers No source, Email and Document; the document list is asked for only when Document is chosen.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { InteractionClient, SourceDocumentPage, SourceView } from "../../apps/web/src/features/interactions/interaction-client";
import { InteractionSessionProvider } from "../../apps/web/src/features/interactions/interaction-session";
import { SourceChooser, type SourceChoice } from "../../apps/web/src/features/interactions/SourceChooser";
import { SourcePanel } from "../../apps/web/src/features/interactions/SourcePanel";
import { RecordsProblem } from "../../apps/web/src/shared/records/records-client";

afterEach(cleanup);

const ID = "5eed0003-0000-4000-8000-000000005025";

function renderPanel(getInteractionSource: () => Promise<SourceView>, sourceType: "email" | "document" | "calendar-event" = "email") {
  const client = { getInteractionSource: vi.fn(getInteractionSource) } as unknown as InteractionClient;
  render(<InteractionSessionProvider client={client}><SourcePanel interactionId={ID} sourceType={sourceType} /></InteractionSessionProvider>);
  return client;
}

describe("View source panel (UI-06)", () => {
  it("fr_023 asks nothing until View source is chosen, then shows the header the door gave", async () => {
    const client = renderPanel(async () => ({ outcome: "opened", sourceType: "email", title: "Joint working group preparation", date: "2025-05-05T19:59:00.000Z", fromName: "Keira Hurley", openUrl: null }));
    expect(client.getInteractionSource).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "View source" }));
    const panel = await screen.findByTestId("source-panel");
    expect(within(panel).getByTestId("source-title").textContent).toBe("Joint working group preparation");
    expect(within(panel).getByText(/Keira Hurley/)).toBeTruthy();
    expect(client.getInteractionSource).toHaveBeenCalledWith(ID);
    // No link when the system gave none.
    expect(within(panel).queryByRole("link")).toBeNull();
  });

  // F-024 CR-F024-06: a document source opens the hub's document page, inside the app, which decides again who may open it.
  it("fr_023 a document shows its type and Open document, a link to its page in the hub", async () => {
    renderPanel(async () => ({ outcome: "opened", sourceType: "document", title: "Network briefing", date: "2026-11-02T00:00:00.000Z", documentType: "Briefing", openUrl: "/documents/drive-network/sim-SRC-005" }), "document");
    fireEvent.click(screen.getByRole("button", { name: "View source" }));
    const link = await screen.findByRole("link", { name: "Open document" });
    expect(link.getAttribute("href")).toBe("/documents/drive-network/sim-SRC-005");
    expect(link.getAttribute("target")).toBeNull();
    expect(screen.getByText(/Briefing/)).toBeTruthy();
  });

  it("fr_017 a document source never links to an outside address, even an https one", async () => {
    renderPanel(async () => ({ outcome: "opened", sourceType: "document", title: "Network briefing", openUrl: "https://sharepoint.invalid/network/general" }), "document");
    fireEvent.click(screen.getByRole("button", { name: "View source" }));
    await screen.findByTestId("source-panel");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("g3_item_2 a link that is not https is never offered, whatever the door gave", async () => {
    renderPanel(async () => ({ outcome: "opened", sourceType: "document", title: "Network briefing", openUrl: "javascript:alert(1)" }), "document");
    fireEvent.click(screen.getByRole("button", { name: "View source" }));
    await screen.findByTestId("source-panel");
    expect(screen.queryByRole("link")).toBeNull();
  });

  it.each<[string, SourceView, "email" | "document" | "calendar-event", string]>([
    ["not yours (email)", { outcome: "source_not_yours", sourceType: "email", ownerName: "Sam Owner" }, "email", "You can't open the original. Sam Owner can."],
    ["not yours (document)", { outcome: "source_not_yours", sourceType: "document", ownerName: "Sam Owner" }, "document", "You can't open the original. It may have been removed, or you may not have access. Ask Sam Owner."],
    ["gone", { outcome: "source_gone", sourceType: "email" }, "email", "The original is no longer available."],
    ["unavailable", { outcome: "source_unavailable", sourceType: "email" }, "email", "The original can't be opened right now. Try again later."],
    ["an event", { outcome: "source_unavailable", sourceType: "calendar-event" }, "calendar-event", "The original can't be opened right now. Try again later."],
    ["no source", { outcome: "no_source" }, "email", "This interaction has no source."],
  ])("fr_023 says %s in words, and shows no title", async (_name, view, sourceType, words) => {
    renderPanel(async () => view, sourceType);
    fireEvent.click(screen.getByRole("button", { name: "View source" }));
    const panel = await screen.findByTestId("source-panel");
    expect(within(panel).getByText(words)).toBeTruthy();
    expect(within(panel).queryByTestId("source-title")).toBeNull();
  });

  it("nfr_ux_10 a failed call says the original can't be opened now, with no code or raw text", async () => {
    renderPanel(async () => { throw new RecordsProblem("unavailable"); });
    fireEvent.click(screen.getByRole("button", { name: "View source" }));
    expect(await screen.findByText("The original can't be opened right now. Try again later.")).toBeTruthy();
  });

  it("nfr_ux_10 opens and closes by keyboard: Escape closes it and focus goes back to the button", async () => {
    renderPanel(async () => ({ outcome: "source_gone", sourceType: "email" }));
    const button = screen.getByRole("button", { name: "View source" });
    button.focus();
    fireEvent.click(button);
    const panel = await screen.findByTestId("source-panel");
    await waitFor(() => expect(document.activeElement).toBe(panel));
    fireEvent.keyDown(panel, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("source-panel")).toBeNull());
    expect(document.activeElement).toBe(button);
  });

  it("nfr_ux_10 the panel closes with its own Close button, and View source opens it again", async () => {
    renderPanel(async () => ({ outcome: "source_gone", sourceType: "email" }));
    fireEvent.click(screen.getByRole("button", { name: "View source" }));
    await screen.findByTestId("source-panel");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByTestId("source-panel")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "View source" }));
    expect(await screen.findByTestId("source-panel")).toBeTruthy();
  });
});

// ----- the chooser -----

const PAGE: SourceDocumentPage = {
  complete: true,
  documents: [
    { sourceLink: "drive-network/sim-SRC-005", fileName: "Network briefing", documentType: "Briefing", date: "2026-11-02T00:00:00.000Z" },
    { sourceLink: "drive-network/sim-SRC-004", fileName: "Older note", documentType: "Note", date: "2026-10-01T00:00:00.000Z" },
  ],
};

function Harness({ client, start }: { client: Partial<InteractionClient>; start?: SourceChoice }) {
  const [choice, setChoice] = useState<SourceChoice>(start ?? { kind: "none", reference: "" });
  return (
    <InteractionSessionProvider client={client as InteractionClient}>
      <SourceChooser value={choice} onChange={setChoice} />
      <output data-testid="choice">{JSON.stringify(choice)}</output>
    </InteractionSessionProvider>
  );
}

describe("source choice on the form (UI-02, FR-024)", () => {
  it("fr_024 starts at No source, offers Email and Document, and asks for no list until Document is chosen", () => {
    const listSourceDocuments = vi.fn(async () => PAGE);
    render(<Harness client={{ listSourceDocuments }} />);
    const kind = screen.getByLabelText("Source type") as HTMLSelectElement;
    expect([...kind.options].map((option) => option.textContent)).toEqual(["No source", "Email", "Document"]);
    expect(kind.value).toBe("none");
    expect(listSourceDocuments).not.toHaveBeenCalled();
  });

  it("fr_024 an email is chosen by pasting its link or id", () => {
    render(<Harness client={{}} />);
    fireEvent.change(screen.getByLabelText("Source type"), { target: { value: "email" } });
    fireEvent.change(screen.getByLabelText("Email link or id"), { target: { value: "https://outlook.office.com/mail/id/AAMkAD-SRC-017-U004" } });
    expect(JSON.parse(screen.getByTestId("choice").textContent ?? "")).toEqual({ kind: "email", reference: "https://outlook.office.com/mail/id/AAMkAD-SRC-017-U004" });
  });

  it("fr_024 a document is chosen from the list the door gave, and its sourceLink is what is kept", async () => {
    const listSourceDocuments = vi.fn(async () => PAGE);
    render(<Harness client={{ listSourceDocuments }} />);
    fireEvent.change(screen.getByLabelText("Source type"), { target: { value: "document" } });
    const documents = (await screen.findByLabelText("Document")) as HTMLSelectElement;
    expect([...documents.options].map((option) => option.textContent)).toEqual(["Choose a document", "Network briefing", "Older note"]);
    fireEvent.change(documents, { target: { value: "drive-network/sim-SRC-005" } });
    expect(JSON.parse(screen.getByTestId("choice").textContent ?? "")).toEqual({ kind: "document", reference: "drive-network/sim-SRC-005" });
    expect(screen.queryByText("Only the newest documents are listed. Paste the document's link if yours is not here.")).toBeNull();
  });

  it("fr_024 a list that is not complete says so and offers a box for the document's link", async () => {
    render(<Harness client={{ listSourceDocuments: async () => ({ ...PAGE, complete: false }) }} />);
    fireEvent.change(screen.getByLabelText("Source type"), { target: { value: "document" } });
    expect(await screen.findByText("Only the newest documents are listed. Paste the document's link if yours is not here.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Or paste the document's link"), { target: { value: "drive-network/sim-SRC-001" } });
    expect(JSON.parse(screen.getByTestId("choice").textContent ?? "").reference).toBe("drive-network/sim-SRC-001");
  });

  it("nfr_ux_10 a list that failed says so in words and still offers the box for the link", async () => {
    render(<Harness client={{ listSourceDocuments: async () => { throw new RecordsProblem("unavailable"); } }} />);
    fireEvent.change(screen.getByLabelText("Source type"), { target: { value: "document" } });
    expect(await screen.findByText("The documents could not be listed right now. Paste the document's link instead, or try again later.")).toBeTruthy();
    expect(screen.getByLabelText("Or paste the document's link")).toBeTruthy();
  });

  it("fr_024 a change of kind clears what was pasted, so an email link is never sent as a document", () => {
    render(<Harness client={{ listSourceDocuments: async () => PAGE }} start={{ kind: "email", reference: "AAMkAD-SRC-017-U004" }} />);
    fireEvent.change(screen.getByLabelText("Source type"), { target: { value: "document" } });
    expect(JSON.parse(screen.getByTestId("choice").textContent ?? "")).toEqual({ kind: "document", reference: "" });
  });

  it("nfr_002 the outcome replaces 'Opening the source…' inside the same live region (WCAG 4.1.3)", async () => {
    let release: (view: SourceView) => void = () => {};
    renderPanel(() => new Promise((resolve) => { release = resolve; }));
    fireEvent.click(screen.getByRole("button", { name: "View source" }));
    const region = screen.getByRole("status");
    expect(region.textContent).toBe("Opening the source…");
    release({ outcome: "source_gone", sourceType: "email" });
    await waitFor(() => expect(region.textContent).toBe("The original is no longer available."));
    expect(screen.getByRole("status")).toBe(region);
  });

  it("nfr_002 a refused pasted link is told beside the paste box, which takes the focus", async () => {
    let focusTarget: HTMLElement | null = null;
    render(
      <InteractionSessionProvider client={{ listSourceDocuments: async () => ({ ...PAGE, complete: false }) } as unknown as InteractionClient}>
        <SourceChooser
          value={{ kind: "document", reference: "drive-network/sim-SRC-001" }} onChange={() => undefined} error="Refused."
          controlRef={(element) => { if (element) focusTarget = element; }}
        />
      </InteractionSessionProvider>,
    );
    const pasteBox = await screen.findByLabelText("Or paste the document's link");
    expect(focusTarget).toBe(pasteBox);
    expect(pasteBox.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByLabelText("Document").getAttribute("aria-invalid")).toBeNull();
  });

  it("fr_024 shows the refusal beside the field, and a kept source is said in words", () => {
    render(
      <InteractionSessionProvider client={{} as InteractionClient}>
        <SourceChooser value={{ kind: "email", reference: "x" }} onChange={() => undefined} error="You can't open that source right now, so it can't be added. Check the link or choose another." />
        <SourceChooser value={{ kind: "email", reference: "" }} keptKind="email" onChange={() => undefined} />
      </InteractionSessionProvider>,
    );
    expect(screen.getByText("You can't open that source right now, so it can't be added. Check the link or choose another.")).toBeTruthy();
    expect(screen.getByText("This interaction already has a source. Choose another to replace it, or No source to take it away.")).toBeTruthy();
  });
});
