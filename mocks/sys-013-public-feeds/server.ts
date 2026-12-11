// The public feeds mock (SYS-013): stands in for the three reads of SIM v1.5 section 5.4 (staff directory, policy items,
// consultations) that CON-15 uses. Test code, never deployed (NFR-INT-10). It has its own loopback listener
// (ADR-F037-01; port 3452 when started, 0 in tests; 3448 is the F-041 SaaS mock, DEC-F037-MERGE-02), accepts only
// credentials issued on a run of seed `sys-013`, keeps
// its own request log and applies its own faults. What it applies and leaves out: description.ts.
import { loadContractChecks } from "../shared/contract-checks";
import { faultSettingsFrom, type FaultSettings } from "../shared/public-source-faults";
import { createSourceListener, type ListeningSource } from "../shared/public-source-listener";
import type { SourceLogEntry } from "../shared/public-source-http";
import type { MockRunManager } from "../shared/run-manager";
import { contractPath, describePublicFeedsMock, type FeedsMockDescription } from "./description";
import { createFeedsAnswer } from "./routes";
import { FeedsState } from "./state";

export const SEED_NAME = "sys-013";
export const DEFAULT_PUBLIC_FEEDS_MOCK_PORT = 3452;
// The largest body is the feed-mode control: `{ "mode": ... }`. Over 4 KiB is refused with 413.
const MAX_BODY_BYTES = 4 * 1024;

export type { ListeningSource } from "../shared/public-source-listener";

export interface PublicFeedsMockOptions extends Partial<FaultSettings> {
  manager: MockRunManager;
}

export interface PublicFeedsMock {
  listen(port: number): Promise<ListeningSource>;
  describe(): FeedsMockDescription;
  /** Everything one run has been asked since its start or last reset, in order (for tests; the same as `/status`). */
  requestLog(runId: string): SourceLogEntry[];
  unattributedRequests(): SourceLogEntry[];
}

export function createPublicFeedsMock(options: PublicFeedsMockOptions): PublicFeedsMock {
  const { manager } = options;
  // Each run, the start command's and each scenario engine run's, gets its own state built from the seed;
  // a reset builds it again (SIM-MCK-06).
  manager.registerStateFactory(SEED_NAME, (seed, simulationNow) => new FeedsState(seed, simulationNow));
  const stateOf = (runId: string) => manager.getBackendState<FeedsState>(runId);

  const listener = createSourceListener({
    manager,
    seedName: SEED_NAME,
    maxBodyBytes: MAX_BODY_BYTES,
    logOf: (runId) => stateOf(runId)?.log,
    answer: createFeedsAnswer({
      checks: loadContractChecks(contractPath),
      faults: faultSettingsFrom(options),
      stateOf,
      unattributedRequests: () => listener.unattributedRequests(),
    }),
  });

  return {
    listen: listener.listen,
    describe: describePublicFeedsMock,
    requestLog: (runId) => stateOf(runId)?.log.list() ?? [],
    unattributedRequests: listener.unattributedRequests,
  };
}
