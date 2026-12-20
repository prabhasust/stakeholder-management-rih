// A fingerprint of each committed seed F-039 does not own, and the SYN section 9 volumes, so a test can show that adding the
// three F-039 seeds changed no other record (F-039 FR-033; T-SEED-07). `packVersion` is left out: raising it is expected.
// The same method as tests/helpers/seed-fingerprints.ts (F-040); only the files left out differ.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { reconcile } from "../../data/synthetic/reconcile-local-pack";
import type { RequiredValuesTable } from "../../data/synthetic/reconcile-local-pack";
import { builtLocalPack } from "./built-local-pack";
import type { SeedState } from "./seed-fingerprints";

const SEEDS_FOLDER = "data/synthetic/seeds";
/** The three seeds F-039 adds items to: SYS-015 (Dynamics 365), SYS-019 (portal site) and SYS-024 (Power App calls). */
export const F039_SEEDS = ["sys-015.json", "sys-019.json", "sys-024.json"];
export const F039_SEEDS_BEFORE_FIXTURE = "tests/fixtures/f039-seed/seeds-before.json";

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

/** Every committed seed except F-039's three, and the volumes of the pack the generator builds now. */
export function f039OtherSeedState(): SeedState {
  const names = readdirSync(SEEDS_FOLDER).filter((name) => name.endsWith(".json") && !F039_SEEDS.includes(name)).sort();
  return { seeds: Object.fromEntries(names.map((name) => [name, fingerprint(name)])), volumes: volumes() };
}
