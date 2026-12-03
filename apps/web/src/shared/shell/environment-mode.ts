// The SIMULATED DATA marker rule (F-010 FR-010, FR-011, SIM-PRN-08; threat T-10). It fails safe: the marker is
// hidden only when the web app's own setting says exactly `live` and the backend, if it has answered, says
// exactly `live` too. A missing, misspelt, wrong-case or disagreeing value shows the marker.

/**
 * `webMode` is the profile's mode as the build copied it (unchecked). `backendMode` is the mode in the
 * `GET /api/me` answer, or `undefined` before the user has signed in (the sign-in pages).
 */
export function isSimulatedDataMarkerShown(webMode: unknown, backendMode: unknown): boolean {
  const webSaysLive = webMode === "live";
  const backendUnknownOrLive = backendMode === undefined || backendMode === "live";
  return !(webSaysLive && backendUnknownOrLive);
}
