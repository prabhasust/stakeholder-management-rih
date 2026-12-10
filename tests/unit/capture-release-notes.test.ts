// F-018 T081: the release notes name every requirement that capture does not deliver, with the feature or person who
// carries it, so none is dropped without a trace. Requirement ids covered here: FS-AIC-01, FS-AIC-04, FS-AIC-05,
// FS-ROL-03, NFR-AI-11, NFR-AI-12 (F-020); FS-NOT-06 (F-032); FS-R2-08 (Release 2); FS-ACC-09 (F-009); NFR-UX-08
// (F-036); NFR-SEC-A11 (OI-05); NFR-PRV-01 (the compliance owner, before the pilot).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const RELEASE_NOTES = "docs/release-notes/F-018.md";

/** Each requirement id this feature leaves to another carrier, and the carrier the notes must name beside it. */
const CARRIED: ReadonlyArray<readonly [id: string, carrier: string]> = [
  ["FS-AIC-01", "F-020"],
  ["FS-AIC-04", "F-020"],
  ["FS-AIC-05", "F-020"],
  ["FS-ROL-03", "F-020"],
  ["NFR-AI-11", "F-020"],
  ["NFR-AI-12", "F-020"],
  ["FS-NOT-06", "F-032"],
  ["FS-R2-08", "Release 2"],
  ["FS-ACC-09", "F-009"],
  ["NFR-UX-08", "F-036"],
  ["NFR-SEC-A11", "OI-05"],
  ["NFR-PRV-01", "compliance owner"],
];

describe("F-018 release notes carry what capture leaves out", () => {
  const lines = readFileSync(RELEASE_NOTES, "utf8").split("\n");

  it.each(CARRIED)("%s is named in a row that also names %s", (id, carrier) => {
    const row = lines.find((line) => line.includes(id));
    expect(row, `${id} is not in ${RELEASE_NOTES}`).toBeDefined();
    expect(row!.toLowerCase()).toContain(carrier.toLowerCase());
  });
});
