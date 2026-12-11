// What the sentiment gate tests share (F-020 T056; data-model section 8, rules SM-01 to SM-05): the sign-off a hub administrator
// records, the hash the access log holds for a setting value, the stored field-mode rows, and a profile that says the hub runs
// in another environment than the developer's. Test code only; every name and reference is synthetic.
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_LOCAL_PROFILE } from "../../scripts/local-system/start-system";
import { callHub } from "./assistant-ask";
import { U4 as HUB_ADMINISTRATOR } from "./assistant-key";
import type { StartedSystem } from "./started-system";

export const SENTIMENT_PATH = "/api/v1/ai/field-modes/capture-item/sentiment";
export const SENTIMENT_KEY = "ai.fieldMode:capture-item.sentiment";
export const SIGN_OFF = { signer: "Synthetic Reviewer", date: "2026-12-01", reference: "SYNTHETIC-SIGN-OFF-0001" };
export { HUB_ADMINISTRATOR };

/** The hash the access log holds for a setting value: SHA-256 of its JSON text (F-006 FR-031). */
export const valueHash = (value: unknown): string => createHash("sha256").update(JSON.stringify(value)).digest("hex");

/** The administrator asks for a mode of sentiment. `extra` carries the sign-off or any other property of the request. */
export async function putSentiment(system: StartedSystem, mode: string, extra: Record<string, unknown> = {}) {
  return callHub(system, "PUT", SENTIMENT_PATH, await system.tokenFor(HUB_ADMINISTRATOR), { mode, ...extra });
}

export async function readSentiment(system: StartedSystem) {
  return callHub(system, "GET", SENTIMENT_PATH, await system.tokenFor(HUB_ADMINISTRATOR));
}

/** The stored field-mode rows of one column of capture items. */
export const fieldModeRowsOf = (system: StartedSystem, column: string) =>
  system.records.readRows("srih_aifieldmodes").filter((row) => row.srih_column === column && row.srih_table === "capture-item");

/** The settings-change entries of the access log for sentiment, oldest first. */
export const sentimentEntries = (system: StartedSystem) =>
  system.records.accessLogRows().filter((row) => row.srih_action === "settings-change" && row.srih_settingkey === SENTIMENT_KEY);

/** Every settings-change entry that was a refusal, whatever the setting. */
export const refusalEntries = (system: StartedSystem) =>
  system.records.accessLogRows().filter((row) => row.srih_action === "settings-change" && row.srih_outcome === "refused");

/**
 * A copy of the local profile that names another environment. The mode stays `simulated`, because the system cannot run on mock
 * tokens in any other mode; the gate asks for both (DEC-F020-11), so a `simulated` profile in `sandbox` is not a simulation.
 */
export function profileInEnvironment(environment: "developer" | "simulation" | "sandbox"): string {
  const profile = JSON.parse(readFileSync(DEFAULT_LOCAL_PROFILE, "utf8"));
  profile.environment = environment;
  const path = join(mkdtempSync(join(tmpdir(), "srih-sentiment-profile-")), "profile.json");
  writeFileSync(path, JSON.stringify(profile, null, 2));
  return path;
}
