// A fingerprint of each committed seed and the SYN §9 volumes, so a test can show that adding the messaging seed
// changed no other record (F-040 FR-023; T-SEED-07). `packVersion` is left out: raising it is expected.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { reconcile } from "../../data/synthetic/reconcile-local-pack";
import type { RequiredValuesTable } from "../../data/synthetic/reconcile-local-pack";
import { builtLocalPack } from "./built-local-pack";

const SEEDS_FOLDER = "data/synthetic/seeds";
const MESSAGING_SEED = "sys-020.json";

export interface SeedState {
  seeds: Record<string, string>;
  volumes: Record<string, number | string | null>;
}

function withoutPackVersion(key: string, value: unknown): unknown {
  return key === "packVersion" ? undefined : value;
}

function fingerprint(fileName: string): string {
  const content: unknown = JSON.parse(readFileSync(join(SEEDS_FOLDER, fileName), "utf8"));
  return createHash("sha256").update(JSON.stringify(content, withoutPackVersion)).digest("hex");
}

function volumes(): SeedState["volumes"] {
  const table = JSON.parse(readFileSync("data/synthetic/reconciliation/local-required-values.json", "utf8")) as RequiredValuesTable;
  const { pack, plants, seeds } = builtLocalPack();
  const rows = reconcile({ pack, plants, seeds }, table).values.filter((value) => value.kind === "volume" || value.kind === "report");
  return Object.fromEntries(rows.map((row) => [row.valueId, row.found]));
}

/** Every committed seed except the messaging seed, and the volumes of the pack the generator builds now. */
export function currentSeedState(): SeedState {
  // Every file in the folder, the directory change set included (it is not a mock seed, but it must not change either).
  const names = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json") && name !== MESSAGING_SEED).sort();
  return { seeds: Object.fromEntries(names.map((name) => [name, fingerprint(name)])), volumes: volumes() };
}
