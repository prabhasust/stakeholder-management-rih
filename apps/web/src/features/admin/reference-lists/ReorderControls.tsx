// "Move up" and "Move down" for one value of a list with a set order (F-034 FR-002; admin-area-ui.md section 2). The first value
// has no Move up and the last no Move down. The screen sends the whole list in its new order; this part only says which way.
import { SecondaryButton } from "../../../shared/components/SecondaryButton";

export type MoveDirection = "up" | "down";

interface ReorderControlsProps {
  /** The value's name, so the buttons say what they move ("Move up Briefer"). */
  name: string;
  isFirst: boolean;
  isLast: boolean;
  /** True while a save runs: a second move waits for the first. */
  disabled: boolean;
  onMove: (direction: MoveDirection) => void;
}

export function ReorderControls({ name, isFirst, isLast, disabled, onMove }: ReorderControlsProps) {
  return (
    <>
      {!isFirst && <SecondaryButton label="Move up" name={`Move up ${name}`} disabled={disabled} onClick={() => onMove("up")} />}
      {!isLast && <SecondaryButton label="Move down" name={`Move down ${name}`} disabled={disabled} onClick={() => onMove("down")} />}
    </>
  );
}
