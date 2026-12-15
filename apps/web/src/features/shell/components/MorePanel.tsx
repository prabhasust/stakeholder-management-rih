// The menu panel that More opens at phone width (F-010 FR-023): a native modal dialog holding the same groups and items
// as the left navigation, so it lists exactly what the user's roles allow. Escape or choosing an item closes it, and
// focus goes back to More.
// F-018 (CR-F018-05): "Log an interaction" comes first, for use straight after a meeting.
import type { RefObject } from "react";
import type { NavigationItemKey } from "../../../../../../packages/navigation-catalogue";
import { PrimaryButton } from "../../../shared/components/PrimaryButton";
import { useModalDialog } from "../../../shared/components/useModalDialog";
import { useMayCreate } from "../../../shared/records/useMayCreate";
import { navigate } from "../../../shared/shell/routing";
import { NavigationGroups } from "./Navigation";
import { HOME_TILES, shownTiles } from "./pages/HomeTiles";

interface MorePanelProps {
  open: boolean;
  allowedKeys: readonly NavigationItemKey[];
  currentPath: string;
  onClose: () => void;
  returnFocusTo?: RefObject<HTMLElement | null>;
}

/** Home's way in to the log form, offered under the same rules. Drawn only while the panel is open. */
function QuickLog({ allowedKeys, onChoose }: { allowedKeys: readonly string[]; onChoose: () => void }) {
  const mayCreate = useMayCreate();
  const log = shownTiles(allowedKeys).find((tile) => tile.key === HOME_TILES[0].key);
  if (!mayCreate || log === undefined) return null;
  return (
    <div className="more-panel-log">
      <PrimaryButton label={log.words} onClick={() => { onChoose(); navigate(log.path); }} />
    </div>
  );
}

export function MorePanel({ open, allowedKeys, currentPath, onClose, returnFocusTo }: MorePanelProps) {
  const { dialogRef, handleClose } = useModalDialog(open, onClose, returnFocusTo);
  const close = () => dialogRef.current?.close();
  return (
    <dialog ref={dialogRef} aria-label="Menu" className="more-panel" data-testid="more-panel" onClose={handleClose}>
      {open && (
        <>
          <QuickLog allowedKeys={allowedKeys} onChoose={close} />
          <NavigationGroups allowedKeys={allowedKeys} currentPath={currentPath} onChoose={close} />
        </>
      )}
    </dialog>
  );
}
