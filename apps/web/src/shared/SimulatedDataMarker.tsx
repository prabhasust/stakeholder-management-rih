// The SIMULATED DATA marker (FR-032, SIM-DAT-09, FE-30; F-010 FR-010, FR-011). It decides for itself from the two modes it is
// given, using the fail-safe rule, so no caller can pass "hide". The icon has a text name, so the marker never relies on
// colour or shape alone (FR-021).
import { isSimulatedDataMarkerShown } from "./shell/environment-mode";

export function SimulatedDataMarker({ webMode, backendMode }: { webMode: unknown; backendMode: unknown }) {
  if (!isSimulatedDataMarkerShown(webMode, backendMode)) return null;
  return (
    <div className="simulated-data-marker" role="note" data-testid="simulated-data-marker">
      <span role="img" aria-label="Simulated" className="simulated-data-icon">!</span>
      <span className="simulated-data-words">SIMULATED DATA</span>
    </div>
  );
}
