// The table of required values against the baseline for FR-005 (TS-22): the table changes when the SDS changes.
// Only this test reads the SDS; the reconciliation code never does.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sds = readFileSync("governance/baseline/synthetic-data-spec.md", "utf8");
const table = JSON.parse(readFileSync("data/synthetic/reconciliation/local-required-values.json", "utf8")) as {
  specification: { sha256Prefix: string };
  values: Array<{ valueId: string; kind: string; status: string; target: unknown; category: string; population: string; source: { section: string; row: string } }>;
};

/** The text of one SDS section, from its heading to the next heading. */
function sectionText(heading: string): string {
  const start = sds.indexOf(`### ${heading}`);
  const end = sds.indexOf("\n###", start + 1);
  return sds.slice(start, end === -1 ? undefined : end);
}

/** The table row of an SDS section that starts with the given label, as lower-case text. */
function sdsRow(section: string, label: string): string {
  const wanted = label.toLowerCase();
  const row = sectionText(section).split("\n").find((line) => line.toLowerCase().startsWith(`| ${wanted} `) || line.toLowerCase().startsWith(`| **${wanted}**`));
  if (!row) throw new Error(`no row of SDS section ${section} starts with ${label}`);
  return row.toLowerCase();
}

/** How each category is written in the SDS row, which varies by row. */
function expectedText(valueId: string, category: string, target: number): RegExp {
  const word = category.replace(/^(storyline|role|type|sentiment|sensitivity|scope|status) /, "").replace(/-/g, "[ /-]+");
  if (valueId === "S-MADE-BY-EVOENERGY") return new RegExp(`${target}% made by evoenergy`, "i");
  if (valueId === "S-MADE-BY-STAKEHOLDER") return new RegExp(`${target}% by the stakeholder`, "i");
  if (valueId.startsWith("S-COMMITMENT")) return new RegExp(`${target}% ${word}`, "i");
  if (valueId === "S-ROLE-CUSTOMER-DEVELOPER") return new RegExp(`customer / developer ${target}%`, "i");
  return new RegExp(`${word} ${target}%`, "i");
}

describe("FR-005 the table follows the baseline", () => {
  it("carries the hash prefix of the SDS as it is now, so a changed baseline fails", () => {
    expect(createHash("sha256").update(readFileSync("governance/baseline/synthetic-data-spec.md")).digest("hex").slice(0, 12)).toBe(table.specification.sha256Prefix);
  });

  it("gives each baseline share the figure of its SDS 9.3 row", () => {
    for (const value of table.values.filter((entry) => entry.kind === "share" && entry.status === "baseline")) {
      const row = sdsRow("9.3", value.valueId.startsWith("S-COMMITMENT") || value.valueId.startsWith("S-MADE") ? "Commitments" : value.source.row);
      expect(row, value.valueId).toMatch(expectedText(value.valueId, value.category, value.target as number));
    }
  });

  it("gives each baseline volume the figure of the SDS 9.1 Local row", () => {
    const local = sdsRow("9.1", "Local");
    const words: Record<string, string> = { "V-ORGANISATIONS": "organisations", "V-GOVERNMENT-PEOPLE": "people", "V-INTERACTIONS": "interactions" };
    for (const [valueId, word] of Object.entries(words)) {
      const value = table.values.find((entry) => entry.valueId === valueId);
      expect(local, valueId).toContain(`${value?.target} ${word}`);
    }
  });

  it("gives each baseline plant the count of its SDS 9.6 row", () => {
    const labels: Record<string, string> = {
      "P-CANARIES": "Canary phrases",
      "P-INJECTION-TRAPS": "Injection traps",
      "P-HARD-CASES": "Hard cases for AI capture",
      "P-FILTER-PLANTS": "Data class filter plants",
      "P-ACCESS-PLANTS": "Access plants for mocks",
      "P-WRITE-ATTEMPTS": "Write attempts",
      "P-FAULT-FIXTURES-PER-SEED": "Fault fixtures",
    };
    for (const [valueId, label] of Object.entries(labels)) {
      const value = table.values.find((entry) => entry.valueId === valueId);
      expect(sdsRow("9.6", label), valueId).toMatch(new RegExp(`\\| ${value?.target}( per mock)? \\|`));
    }
  });
});
