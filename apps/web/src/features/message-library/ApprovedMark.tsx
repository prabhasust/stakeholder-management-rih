// The approved mark (F-022 FR-019, FR-023, NFR-UX-04): a lock icon and the word "Approved". It is shown only on wording that is
// an approved version, and never on draft or in-review wording, which carries `NotApprovedLabel` instead. The sensitivity badge
// is a separate mark and does not stand in for this one.
import { Icon } from "../../shared/components/Icon";
import "../../shared/components/primitives.css";

export function ApprovedMark() {
  return (
    <span className="chip" data-testid="approved-mark">
      <Icon name="lock" />
      <span>Approved</span>
    </span>
  );
}
