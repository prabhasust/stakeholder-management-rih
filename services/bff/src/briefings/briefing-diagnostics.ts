// F-030 payload-free diagnostics (plan, "Support and monitoring"; NFR-SEC-L01): one JSON line on the BFF's log output holding a fixed
// name, the request id and counts by a fixed reason, and nothing else: no line text, no record id, no title, no token. They tell an
// operator that something went wrong in the briefing path; the access log holds the facts.

/** The two diagnostics the plan names, and no others. `briefing_lines_dropped` is written by the AI path (T020). */
export const BRIEFING_DIAGNOSTICS = ["briefing_lines_dropped", "pdf_characters_replaced"] as const;
export type BriefingDiagnosticName = typeof BRIEFING_DIAGNOSTICS[number];

// The same shape as a request id the hub accepts; anything else is written as `invalid`, so no free text gets in.
const PLAIN_IDENTIFIER = /^[A-Za-z0-9_.:-]{1,64}$/;
const REASON = /^[a-z][a-z-]{0,39}$/;

/** One diagnostic line. Throws for a name or reason outside the fixed shapes, so a value can never be used as a name or a reason. */
export function briefingDiagnosticLine(name: BriefingDiagnosticName, requestId: string, counts: Readonly<Record<string, number>>): string {
  if (!(BRIEFING_DIAGNOSTICS as readonly string[]).includes(name)) throw new Error("Unknown briefing diagnostic");
  for (const [reason, count] of Object.entries(counts)) {
    if (!REASON.test(reason) || !Number.isInteger(count) || count < 0) throw new Error("A briefing diagnostic holds only counts by a fixed reason");
  }
  return JSON.stringify({ diagnostic: name, requestId: PLAIN_IDENTIFIER.test(requestId) ? requestId : "invalid", counts });
}

/** Writes the line to the log output, as the access diagnostics do; a test may give its own writer. */
export function writeBriefingDiagnostic(
  name: BriefingDiagnosticName, requestId: string, counts: Readonly<Record<string, number>>,
  writeLine: (line: string) => void = (line) => { process.stdout.write(`${line}\n`); },
): void {
  writeLine(briefingDiagnosticLine(name, requestId, counts));
}
