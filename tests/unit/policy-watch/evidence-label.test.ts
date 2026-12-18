// F-045 T087 (T-EVD-01; NFR-002, NFR-INT-11, SIM-PRN-09, US4-9): every evidence file under specs/045-policy-and-consultation-watch/evidence/ that reports a run against the feeds or
// portal mock says it is "simulated early warning" and holds the "cannot prove" list of test-strategy.md. The test counts the files and fails on zero, so an empty folder
// cannot pass. The checker is a function, tried on text that should fail as well as on the real files.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const EVIDENCE_DIRECTORY = "specs/045-policy-and-consultation-watch/evidence";
const LABEL = "simulated early warning";
/** The three things the mocks cannot show (test-strategy.md, "What the evidence cannot prove"), each by words the list always holds. */
const CANNOT_PROVE = [
  { what: "the format, limits and location of real public sources and portals", pattern: /real public sources/i },
  { what: "that a real portal lets a service identity read a person's receipt", pattern: /service identity (can )?read/i },
  { what: "real Dataverse enforcement of the watch rules", pattern: /real Dataverse/i },
];

/** What is missing from an evidence file's text; empty when it carries the label and the whole list. */
function missingFrom(text: string): string[] {
  const missing: string[] = [];
  if (!text.toLowerCase().includes(LABEL)) missing.push(`the label "${LABEL}"`);
  if (!/cannot prove/i.test(text)) missing.push(`a "cannot prove" heading`);
  for (const item of CANNOT_PROVE) if (!item.pattern.test(text)) missing.push(`the "cannot prove" item: ${item.what}`);
  return missing;
}

const evidenceFiles = (): string[] => (existsSync(EVIDENCE_DIRECTORY) ? readdirSync(EVIDENCE_DIRECTORY).filter((name) => name.endsWith(".md")) : []);

describe("T-EVD-01 the evidence says it is simulated early warning and what it cannot prove (nfr_002, us4_9)", () => {
  it("us4_9 there is at least one evidence file (a count of zero fails)", () => {
    expect(evidenceFiles().length).toBeGreaterThan(0);
  });

  it("us4_9 every evidence file carries the label and the whole cannot-prove list", () => {
    for (const name of evidenceFiles()) expect({ file: name, missing: missingFrom(readFileSync(join(EVIDENCE_DIRECTORY, name), "utf8")) }).toEqual({ file: name, missing: [] });
  });

  it("us4_9 the check names what is missing from a file with no label, and from one with half the list", () => {
    expect(missingFrom("A run passed.")).toHaveLength(5);
    const half = `Simulated early warning only. What this evidence cannot prove: the format of real public sources.`;
    expect(missingFrom(half)).toEqual([
      `the "cannot prove" item: that a real portal lets a service identity read a person's receipt`,
      `the "cannot prove" item: real Dataverse enforcement of the watch rules`,
    ]);
  });
});
