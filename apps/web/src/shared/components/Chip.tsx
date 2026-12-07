// The chip of F-050 FR-013 and FR-059: a topic chip is its text; a role chip says "<Role name> · <count>" and shows the last
// date the role was seen when it has focus. The role is held on the link to an interaction (decision D2), so the chip
// never says it belongs to the person: it counts how often the person has been seen in that role.
import { useId } from "react";
import { formatDate } from "../format/date-time";
import "./primitives.css";

type ChipProps =
  | { kind: "topic"; label: string }
  | { kind: "role"; roleName: string; count: number; lastDate: string };

export function Chip(props: ChipProps) {
  const detailId = useId();
  if (props.kind === "topic") {
    return <span className="chip" data-testid="chip">{props.label}</span>;
  }
  return (
    <span className="chip chip-role" data-testid="chip" tabIndex={0} aria-describedby={detailId}>
      {props.roleName} · {props.count}
      {/* Shown on focus by the stylesheet; always in the page so a screen reader reads it with the chip. */}
      <span id={detailId} className="chip-detail">Last seen {formatDate(props.lastDate)}</span>
    </span>
  );
}
