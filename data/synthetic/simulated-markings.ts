// Format-specific simulated-data markings for FR-006 and SYN-SAF-10.
import type { PackItem } from "./types";

export const SIMULATED_FOOTER = "SIMULATED DATA – NOT A REAL COMMUNICATION";
export const SIMULATED_WATERMARK = "SIMULATED DATA";

/** Adds the specified footer or watermark to a plain output form. */
export function addSimulatedMarking(
  kind: PackItem["kind"] | "letter" | "pdf",
  form: Record<string, unknown>,
): Record<string, unknown> {
  if (kind === "letter" || kind === "pdf") {
    return { ...form, simulatedWatermark: SIMULATED_WATERMARK };
  }
  if (kind === "email" || kind === "document" || kind === "transcript" || kind === "export") {
    return { ...form, simulatedFooter: SIMULATED_FOOTER };
  }
  return { ...form, simulatedMarking: "SIMULATED DATA" };
}
