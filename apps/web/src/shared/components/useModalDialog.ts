// Opens and closes a native modal <dialog> from a React `open` value (F-010 shell-ui.md: More panel, privacy notice,
// command palette; F-051: the register's dialogs, so it lives in shared). The browser traps focus inside an open modal
// dialog and sends `cancel` when Escape is pressed; this hook keeps the dialog in step with `open` and, when it closes
// or is removed from the page, gives focus back to the element that had it before it opened, or to `returnFocusTo`
// when given (FR-020).
import { useCallback, useEffect, useRef, type RefObject } from "react";

export function useModalDialog(open: boolean, onClose: () => void, returnFocusTo?: RefObject<HTMLElement | null>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const focusedBefore = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      focusedBefore.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // A dialog that is removed while open sends no `close`. While it is still on the page the opener is behind it and
  // cannot take focus, so this does nothing in that case (React's development double run).
  useEffect(() => () => {
    if (dialogRef.current === null) focusedBefore.current?.focus();
  }, []);

  // The dialog closed (Escape, a choice, or `open` becoming false): tell the owner, and put focus back.
  const handleClose = useCallback(() => {
    onClose();
    (returnFocusTo?.current ?? focusedBefore.current)?.focus();
  }, [onClose, returnFocusTo]);

  return { dialogRef, handleClose };
}
