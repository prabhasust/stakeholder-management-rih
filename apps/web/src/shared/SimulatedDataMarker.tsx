// The SIMULATED DATA marker (FR-032, SIM-DAT-09, FE-30): shown on every screen in simulated mode.

export function SimulatedDataMarker({ show }: { show: boolean }) {
  if (!show) return null;
  return <div className="simulated-data-marker" role="note">SIMULATED DATA</div>;
}
