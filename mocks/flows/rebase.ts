// Date re-basing for the flows mock (SYN-SEED-03, SIM-MCK-15): the seed holds minutes before or after T,
// and T is the moment the mock run is created.

/** Returns the ISO time that lies `offsetMinutes` from the anchor. */
export function rebaseMinutes(anchor: Date, offsetMinutes: number): string {
  return new Date(anchor.getTime() + offsetMinutes * 60_000).toISOString();
}
