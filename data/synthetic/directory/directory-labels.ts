// Reads the words the directory records use from the two baseline tables (FR-033, SIM-DAT-01):
// the SIM 6.2 "Persona" column and the SYN 5.3 "Character" column. The generator never writes display text of its own.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

/** A refusal with a plain message that stops the directory generator. It never quotes a name. */
export class DirectoryStopped extends Error {}

export interface BaselineFiles {
  integrationSimulationSpec: string;
  syntheticDataSpec: string;
}

export const DEFAULT_BASELINE: BaselineFiles = {
  integrationSimulationSpec: "governance/baseline/integration-simulation-spec.md",
  syntheticDataSpec: "governance/baseline/synthetic-data-spec.md",
};

export interface DirectoryLabels {
  /** Cells of the SIM 6.2 "Persona" column, in table order. */
  personaCells: string[];
  /** Cells of the SYN 5.3 "Character" column, in table order. */
  characterCells: string[];
  baselineHashes: { integrationSimulationSpec: string; syntheticDataSpec: string };
}

function readBaseline(path: string): Buffer {
  try {
    return readFileSync(path);
  } catch {
    throw new DirectoryStopped("A baseline file could not be read, so the directory labels cannot be made. Nothing was written.");
  }
}

/** The first cell of every body row of the table under the heading. */
function firstColumnUnder(text: string, heading: string): string[] {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.startsWith(heading));
  const rows: string[] = [];
  if (start >= 0) {
    for (const line of lines.slice(start + 1)) {
      if (line.startsWith("|")) rows.push(line.split("|")[1].trim());
      else if (rows.length > 0) break;
    }
  }
  // The first two rows are the column titles and the line under them.
  const cells = rows.slice(2);
  if (cells.length === 0) {
    throw new DirectoryStopped(`The baseline table under "${heading.trim()}" could not be found, so the directory labels cannot be made. Nothing was written.`);
  }
  return cells;
}

const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

export function readDirectoryLabels(files: BaselineFiles = DEFAULT_BASELINE): DirectoryLabels {
  const simulation = readBaseline(files.integrationSimulationSpec);
  const synthetic = readBaseline(files.syntheticDataSpec);
  return {
    personaCells: firstColumnUnder(simulation.toString("utf8"), "### 6.2 "),
    characterCells: firstColumnUnder(synthetic.toString("utf8"), "### 5.3 "),
    baselineHashes: { integrationSimulationSpec: sha256(simulation), syntheticDataSpec: sha256(synthetic) },
  };
}
