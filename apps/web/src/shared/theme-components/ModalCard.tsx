// A card shown over the page as a native modal dialog (F-051 FR-056): for a step that asks the user to confirm or
// choose. It is on screen while it is rendered. The browser keeps focus inside it; Escape and the caller's own Cancel
// remove it, and focus goes back to the button that opened it.
import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { useModalDialog } from "../components/useModalDialog";
import "./theme-components.css";

interface ModalCardProps {
  /** The id of the heading that names the dialog. */
  labelledBy: string;
  testId: string;
  onClose: () => void;
  children: ReactNode;
}

export function ModalCard({ labelledBy, testId, onClose, children }: ModalCardProps) {
  const { dialogRef } = useModalDialog(true, onClose);

  // The dialog's heading takes focus, not its first control: a first control that is a link would open its preview
  // card. A layout effect, so the heading is marked before the hook opens the dialog; the browser reads `autofocus`
  // then, and React has no prop that writes the attribute.
  useLayoutEffect(() => {
    const heading = document.getElementById(labelledBy);
    heading?.setAttribute("tabindex", "-1");
    heading?.setAttribute("autofocus", "");
  }, [labelledBy]);

  // Escape closes wherever focus is, also when the focused control inside has just been switched off.
  useEffect(() => {
    const closeOnEscape = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    // tabIndex -1: a dialog that scrolls would otherwise become a Tab stop of its own.
    <dialog ref={dialogRef} role="dialog" tabIndex={-1} aria-modal="true" aria-labelledby={labelledBy} className="modal-card" data-testid={testId}
      // The browser's own closing is held back: the dialog leaves the page when its owner stops rendering it.
      onCancel={(event) => event.preventDefault()}>
      {children}
    </dialog>
  );
}
