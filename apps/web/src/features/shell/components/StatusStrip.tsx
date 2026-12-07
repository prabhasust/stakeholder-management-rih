// The status strip (F-010 FR-010, FR-011, FR-031): the environment mode as text, the SIMULATED DATA marker, and a reserved
// place for connector status that a later feature fills. It has no control and no way to hide the marker. It is shown in
// the header, alone at the top of the sign-in pages, and in the Teams slim bar.
import type { ReactNode } from "react";
import { SimulatedDataMarker } from "../../../shared/SimulatedDataMarker";

const KNOWN_MODES = ["simulated", "sandbox", "live"];

/**
 * The mode as words. Before sign-in only the web app's setting is known, so it is named. After sign-in a mode is named
 * only when the web app and the backend agree: a disagreement, like a value that is not one of the three, is "unknown",
 * the same fail-safe reading the marker uses (data-model.md 1.4). The raw value is never printed.
 */
function modeText(webMode: unknown, backendMode: unknown): string {
  const agreed = backendMode === undefined || backendMode === webMode;
  return agreed && typeof webMode === "string" && KNOWN_MODES.includes(webMode) ? webMode : "unknown";
}

interface StatusStripProps {
  /** The web app's own setting, unchecked. */
  webMode: unknown;
  /** The mode in the GET /api/me answer; `undefined` before sign-in. */
  backendMode: unknown;
  /** What a later feature shows in the reserved connector status place. Nothing in F-010. */
  connectorStatus?: ReactNode;
}

export function StatusStrip({ webMode, backendMode, connectorStatus }: StatusStripProps) {
  return (
    <div role="status" aria-label="Environment" className="status-strip" data-testid="status-strip">
      {/* Read by screen readers and support tools; on screen the SIMULATED DATA pill says it (F-051, design-system C8). */}
      <span data-testid="status-mode" className="visually-hidden">Mode: {modeText(webMode, backendMode)}</span>
      <SimulatedDataMarker webMode={webMode} backendMode={backendMode} />
      {/* Fixed width, so filling it later moves nothing else in the header (BI-21). */}
      {/* The width stays on the element (a token-based value, not a literal), where F-010's test reads it. */}
      <span
        className="connector-status-place"
        data-testid="connector-status-place"
        aria-hidden="true"
        style={{ display: "inline-block", width: "calc(var(--space-unit) * 20)" }}
      >
        {connectorStatus}
      </span>
    </div>
  );
}
