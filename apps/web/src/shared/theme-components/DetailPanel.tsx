// The master-and-detail panel beside a list (design-system.md 4 and 9). Where there is room it sits beside the list;
// on a narrower screen it is a modal dialog over it (from the right, or full screen on a phone), so the browser keeps
// focus inside. Escape and the close button close it; the list then puts focus back on the row it came from.
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "../components/Icon";
import "./theme-components.css";

interface DetailPanelProps {
  /** The panel's accessible name, for example "Details of Alice Puri". */
  label: string;
  /** True when the panel lies over the list and not beside it. */
  overlay: boolean;
  onClose: () => void;
  /** What the overlay's back button says, where there is no list behind it. */
  backWords?: string;
  children: ReactNode;
}

export function DetailPanel({ label, overlay, onClose, backWords = "Back to the list", children }: DetailPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (overlay && element !== null && !element.open) element.showModal();
  }, [overlay]);

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    onClose();
  }

  const content = (
    <>
      <button type="button" className="detail-panel-close" data-testid="detail-close" onClick={onClose}>
        <Icon name={overlay ? "back" : "close"} />
        <span className="detail-panel-close-words">{overlay ? backWords : "Close"}</span>
      </button>
      {children}
    </>
  );

  if (overlay) {
    return (
      <dialog ref={dialog} className="detail-panel detail-panel-overlay" aria-label={label} data-testid="detail-panel" onKeyDown={onKeyDown}>
        {content}
      </dialog>
    );
  }
  return (
    <aside className="detail-panel" aria-label={label} data-testid="detail-panel" onKeyDown={onKeyDown}>
      {content}
    </aside>
  );
}
