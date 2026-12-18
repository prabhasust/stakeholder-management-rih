// The rating the two choices will give, shown while they are made and never typed (F-023 FR-003, FR-004). The band is
// the matrix's own; with no matrix the form says so (message M-20). The backend works both out again when it saves.
import { Callout } from "../../shared/theme-components/Callout";
import type { RiskSettingsView } from "./risk-client";
import { RISK_WORDS } from "./risk-messages";
import { RatingChip } from "./RiskChips";

export function RiskRatingPreview({ likelihood, consequence, matrix }: {
  likelihood: string; consequence: string; matrix: RiskSettingsView["matrix"];
}) {
  const chosen = likelihood !== "" && consequence !== "";
  const cell = matrix?.cells.find((each) => each.likelihood === Number(likelihood) && each.consequence === Number(consequence));
  const band = matrix?.bands.find((each) => each.id === cell?.band) ?? null;
  return (
    <div className="form-field" data-testid="risk-rating-preview">
      <span className="form-label">Rating</span>
      {chosen
        ? <RatingChip rating={Number(likelihood) * Number(consequence)} band={band} />
        : <span>Choose likelihood and consequence.</span>}
      {matrix === null && <Callout tone="info">{RISK_WORDS.matrixNotSetUp}</Callout>}
    </div>
  );
}
