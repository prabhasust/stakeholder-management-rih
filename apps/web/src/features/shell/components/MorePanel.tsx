// The menu panel that More opens at phone width (F-010 FR-023): a native modal dialog holding the same groups and items
// as the left navigation, so it lists exactly what the user's roles allow. Escape or choosing an item closes it, and
// focus goes back to More.
import type { RefObject } from "react";
import type { NavigationItemKey } from "../../../../../../packages/navigation-catalogue";
import { useModalDialog } from "../../../shared/components/useModalDialog";
import { NavigationGroups } from "./Navigation";

interface MorePanelProps {
  open: boolean;
  allowedKeys: readonly NavigationItemKey[];
  currentPath: string;
  onClose: () => void;
  returnFocusTo?: RefObject<HTMLElement | null>;
}

export function MorePanel({ open, allowedKeys, currentPath, onClose, returnFocusTo }: MorePanelProps) {
  const { dialogRef, handleClose } = useModalDialog(open, onClose, returnFocusTo);
  return (
    <dialog ref={dialogRef} aria-label="Menu" className="more-panel" data-testid="more-panel" onClose={handleClose}>
      {open && (
        <NavigationGroups allowedKeys={allowedKeys} currentPath={currentPath} onChoose={() => dialogRef.current?.close()} />
      )}
    </dialog>
  );
}
