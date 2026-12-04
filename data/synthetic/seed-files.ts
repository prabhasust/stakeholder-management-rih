// Which files in the seeds folder are mock seeds (one per catalogue target, `sys-NNN.json`). From pack 2.5.0 the folder
// also holds F-009's planned directory changes (`sys-001-changes.json`, plan.md, data-model.md §2): the identity mock's
// run-time input, not a seed a mock run starts from, so the per-mock readers leave it out.
import { readdirSync } from "node:fs";

const MOCK_SEED_FILE = /^sys-\d{3}\.json$/;

/** True for a mock seed's file name, such as `sys-006.json`; false for `sys-001-changes.json`. */
export function isMockSeedFile(fileName: string): boolean {
  return MOCK_SEED_FILE.test(fileName);
}

/** The mock seed file names in a folder, sorted. */
export function mockSeedFileNames(folder: string): string[] {
  return readdirSync(folder).filter(isMockSeedFile).sort();
}
