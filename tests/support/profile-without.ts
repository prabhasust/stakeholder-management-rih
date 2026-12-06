// A copy of the local simulated profile with one top-level setting removed, for a test that needs the setting missing.
// Test-only.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_LOCAL_PROFILE } from "../../scripts/local-system/start-system";

/** The path of a profile equal to the local one except that `setting` is not there. */
export function profileWithout(setting: string): string {
  const profile = JSON.parse(readFileSync(DEFAULT_LOCAL_PROFILE, "utf8")) as Record<string, unknown>;
  delete profile[setting];
  const path = join(mkdtempSync(join(tmpdir(), "srih-profile-without-")), "profile.json");
  writeFileSync(path, JSON.stringify(profile, null, 2));
  return path;
}
