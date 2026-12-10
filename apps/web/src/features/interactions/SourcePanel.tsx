// "View source" on an interaction's page (F-016 UI-06; FR-023). The button asks the door for the header of the email or
// document the interaction was made from, as the signed-in user may open it, and shows it in a panel. Nothing else on the
// page changes, and nothing of the source is kept: the panel holds the answer only while it is open.
// - Reached and closed by keyboard. Opening moves focus to the panel; Escape or Close closes it and puts focus back on the
//   button.
// - A document source links to its page in the hub (F-024 CR-F024-06). An email's link is shown only when it is an
//   https address, and opens in a new window without passing the page on.
// - Every outcome but "opened" is said in words (UI-07 M-10 to M-13); no code or status number reaches the screen.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton, SECONDARY_BUTTON_CLASS } from "../../shared/components/SecondaryButton";
import "../../shared/theme-components/theme-components.css";
import { formatDate, formatTime } from "../../shared/format/date-time";
import { isDocumentPagePath } from "../documents/document-paths";
import type { SourceView } from "./interaction-client";
import { SOURCE_WORDS } from "./interaction-messages";
import { useInteractionClient } from "./interaction-session";

type SourceType = "email" | "calendar-event" | "document";

type PanelState = { status: "closed" } | { status: "loading" } | { status: "shown"; view: SourceView };

const UNAVAILABLE: SourceView = { outcome: "source_unavailable" };
const isHttps = (address: unknown): address is string => typeof address === "string" && address.startsWith("https://");

/** The words for an outcome that does not show the source. */
function wordsOf(view: SourceView, sourceType: SourceType): string {
  const owner = view.ownerName ?? "the owner";
  switch (view.outcome) {
    case "source_not_yours": return sourceType === "document" ? SOURCE_WORDS.documentNotOpenable(owner) : SOURCE_WORDS.notYours(owner);
    case "source_gone": return SOURCE_WORDS.gone;
    case "no_source": return SOURCE_WORDS.noSource;
    default: return SOURCE_WORDS.unavailable;
  }
}

function OpenedHeader({ view }: { view: SourceView }) {
  return (
    <>
      <h3 data-testid="source-title" style={{ margin: 0 }}>{view.title}</h3>
      <dl style={{ margin: 0 }}>
        {view.date !== undefined && <><dt>Date</dt><dd>{formatDate(view.date)}, {formatTime(view.date)}</dd></>}
        {view.fromName !== undefined && <><dt>From</dt><dd>{view.fromName}</dd></>}
        {view.organiserName !== undefined && <><dt>Organiser</dt><dd>{view.organiserName}</dd></>}
        {view.documentType !== undefined && <><dt>Document type</dt><dd>{view.documentType}</dd></>}
      </dl>
      {view.sourceType === "document"
        ? isDocumentPagePath(view.openUrl) && <InAppLink path={view.openUrl}>Open document</InAppLink>
        : isHttps(view.openUrl) && <a href={view.openUrl} target="_blank" rel="noopener noreferrer">Open in Outlook</a>}
    </>
  );
}

/** @param buttonLabel "View source" on the interaction's page (UI-06); "Open source" on a timeline entry (design 12.1) */
export function SourcePanel({ interactionId, sourceType, buttonLabel = "View source" }: { interactionId: string; sourceType: SourceType; buttonLabel?: string }) {
  const client = useInteractionClient();
  const [state, setState] = useState<PanelState>({ status: "closed" });
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const isOpen = state.status !== "closed";

  // Focus goes to the panel when it opens, so a keyboard user is told what it says.
  useEffect(() => { if (isOpen) panel.current?.focus(); }, [isOpen]);

  async function open() {
    setState({ status: "loading" });
    let view: SourceView;
    try {
      view = await client.getInteractionSource(interactionId);
    } catch {
      // Whatever went wrong, the page says the original cannot be opened now; the cause is for the logs, never the screen.
      view = UNAVAILABLE;
    }
    setState({ status: "shown", view });
  }

  function close() {
    setState({ status: "closed" });
    button.current?.focus();
  }

  const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };

  return (
    <div>
      <button ref={button} type="button" className={SECONDARY_BUTTON_CLASS} aria-expanded={state.status !== "closed"} onClick={() => void open()}>{buttonLabel}</button>
      {state.status !== "closed" && (
        <div
          ref={panel} role="region" aria-label="Source" aria-busy={state.status === "loading"} tabIndex={-1} data-testid="source-panel"
          onKeyDown={onKeyDown} className="theme-card"
        >
          {/* One live region for the whole wait, so what replaces "loading" is announced (WCAG 4.1.3). */}
          <div role="status">
            {state.status === "loading" && <p style={{ margin: 0 }}>{SOURCE_WORDS.loading}</p>}
            {state.status === "shown" && (state.view.outcome === "opened"
              ? <OpenedHeader view={state.view} />
              : <p style={{ margin: 0 }}>{wordsOf(state.view, sourceType)}</p>)}
          </div>
          <SecondaryButton label="Close" onClick={close} />
        </div>
      )}
    </div>
  );
}
