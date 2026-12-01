// Test helper for F-043: probe options built on the test-only doors and the test-only security-event reader.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { DoorId } from "../../data/synthetic/simulation-cast";
import { createTestOnlyDoors, type DoorBehaviour } from "../../mocks/ring-fence-probe/test-only-doors";
import { TestOnlySiem } from "../../mocks/ring-fence-probe/test-only-siem";
import type { ProbeOptions } from "../../mocks/ring-fence-probe/probe";

export const TEST_CANARIES = "tests/fixtures/f043/test-canaries.yaml";
export const CANARY_PHRASES = ["tangerine lantern quorum seventeen", "velvet anchor ledger ninety-one", "copper meadow signal fourteen"];

export interface ProbeHarnessOptions extends Partial<ProbeOptions> {
  behaviours?: Partial<Record<DoorId, DoorBehaviour>>;
  /** Doors that refuse but write no access.denied event. */
  suppressEvents?: DoorId[];
  /** A canary phrase a door puts in its reply. */
  leak?: { door: DoorId; phrase: string };
}

export function probeOptions(options: ProbeHarnessOptions = {}): ProbeOptions & { siem: TestOnlySiem; folder: string } {
  const siem = new TestOnlySiem();
  const folder = options.outputFolder ?? mkdtempSync(join(tmpdir(), "f043-probe-"));
  const { behaviours, suppressEvents, leak, ...rest } = options;
  return {
    doors: createTestOnlyDoors({ siem, behaviours, suppressEvents, leak }),
    security: siem,
    canaryListPath: TEST_CANARIES,
    issueCredential: async (personaId) => `MOCK-TOKEN-${personaId}`,
    outputFolder: folder,
    ...rest,
    siem,
    folder,
  };
}
