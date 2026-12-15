// F-027 T051 (FR-020, SC-007; contracts/dashboards-ui.md section 2): the Board view's one main action. One press makes
// one board pack; a second press while it is on its way is ignored by the caller.
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { DASHBOARD_WORDS } from "./dashboard-messages";

export function BoardPackButton({ isBusy, onPress }: { isBusy: boolean; onPress: () => void }) {
  return <PrimaryButton label={isBusy ? DASHBOARD_WORDS.producing : "Produce board pack"} onClick={onPress} />;
}
