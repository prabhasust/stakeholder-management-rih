// What a list says when the hub could not filter it (F-015 NFR-UX-09; W-10, W-11): 503, 429 or no answer. The chosen role is
// not touched, so "Try again" asks the same question. Nothing is shown as filtered.
import "./role-lens.css";
import { W10_BUSY, W11_TRY_AGAIN } from "./role-lens-words";

export function RoleLensBusy({ onTryAgain }: { onTryAgain: () => void }) {
  return (
    <div className="role-lens-busy" role="alert" data-testid="role-lens-busy">
      <p>{W10_BUSY}</p>
      <button type="button" className="button-ghost" onClick={onTryAgain}>{W11_TRY_AGAIN}</button>
    </div>
  );
}
