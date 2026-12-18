// The label of wording that is not approved (F-022 FR-019, FR-023, NFR-UX-04): "Draft — not approved" or "In review — not approved", with
// a pencil-less plain icon and the words. It never uses the lock of the approved mark, which only an approved version carries.
import { Icon } from "../../shared/components/Icon";
import "../../shared/components/primitives.css";

export function NotApprovedLabel({ status }: { status: "draft" | "in-review" }) {
  return (
    <span className="chip" data-testid="not-approved-label">
      <Icon name="cooling" />
      <span>{status === "draft" ? "Draft — not approved" : "In review — not approved"}</span>
    </span>
  );
}
