// CON-09 target limits (FR-008, FR-012): the time limit, retries, circuit period, location and request limit
// are settings. No source approves a real value (DEC-F012-01), so none is invented here; a missing or
// incomplete set refuses the build, and so does a target recorded outside Australia (CF-12, IT-49).
import { validateTargetLimits, type TargetLimits } from "../shared/types";

/** Returns the limits when they are complete and in Australia; otherwise throws, naming what is missing. */
export function requireTargetLimits(limits: TargetLimits | undefined): TargetLimits {
  if (!limits) {
    throw new Error("CON-09 refuses to build: target limits are missing. Give the time limit, retries, circuit period, processing location and request limit.");
  }
  const missing = validateTargetLimits(limits);
  if (missing.length > 0) {
    throw new Error(`CON-09 refuses to build: target limits are incomplete or unsafe (${[...new Set(missing)].join(", ")}).`);
  }
  return limits;
}
