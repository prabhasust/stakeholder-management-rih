// The consultation portal mock (SYS-023): stands in for the portal row of SIM v1.5 section 5.5 (lodge a submission,
// read its receipt) that CON-16 uses. Test code, never deployed. It has its own loopback listener (ADR-F037-01;
// port 3450 when started, 0 in tests; 3449 is the F-027 reports mock, DEC-F037-MERGE-01), accepts only credentials
// issued on a run of seed `sys-023`, keeps its own request log (a receipt identifier is never written to it, DEC-F037-16) and applies its own faults.
// What it applies and leaves out: description.ts.
import { loadContractChecks } from "../shared/contract-checks";
import { faultSettingsFrom, type FaultSettings } from "../shared/public-source-faults";
import { createSourceListener, type ListeningSource } from "../shared/public-source-listener";
import type { SourceLogEntry } from "../shared/public-source-http";
import type { MockRunManager } from "../shared/run-manager";
import { contractPath, describeConsultationPortalMock, type PortalMockDescription } from "./description";
import { createPortalAnswer } from "./routes";
import { PortalState } from "./state";

export const SEED_NAME = "sys-023";
export const DEFAULT_CONSULTATION_PORTAL_MOCK_PORT = 3450;
// A lodging's text may be up to 20,000 characters; over 64 KiB of body is refused with 413.
const MAX_BODY_BYTES = 64 * 1024;

export type { ListeningSource } from "../shared/public-source-listener";

export interface ConsultationPortalMockOptions extends Partial<FaultSettings> {
  manager: MockRunManager;
}

export interface ConsultationPortalMock {
  listen(port: number): Promise<ListeningSource>;
  describe(): PortalMockDescription;
  /** Everything one run has been asked since its start or last reset, in order (for tests; the same as `/status`). */
  requestLog(runId: string): SourceLogEntry[];
  unattributedRequests(): SourceLogEntry[];
  /** The receipt identifiers of a run. Tests read them here, because the identifier is never logged (portal-mock.md). */
  receiptIds(runId: string): string[];
}

export function createConsultationPortalMock(options: ConsultationPortalMockOptions): ConsultationPortalMock {
  const { manager } = options;
  // Each run gets its own state built from the seeds; a reset builds it again (SIM-MCK-06).
  manager.registerStateFactory(SEED_NAME, (seed, simulationNow) => new PortalState(seed, simulationNow));
  const stateOf = (runId: string) => manager.getBackendState<PortalState>(runId);

  const listener = createSourceListener({
    manager,
    seedName: SEED_NAME,
    maxBodyBytes: MAX_BODY_BYTES,
    logOf: (runId) => stateOf(runId)?.log,
    // DEC-F037-16: the receipt identifier is handled as not published, so a path is logged without it.
    pathForLog: (path) => path.replace(/^\/gov\/submissions\/[^/]+/, "/gov/submissions/{receiptId}"),
    answer: createPortalAnswer({
      checks: loadContractChecks(contractPath),
      faults: faultSettingsFrom(options),
      stateOf,
      unattributedRequests: () => listener.unattributedRequests(),
    }),
  });

  return {
    listen: listener.listen,
    describe: describeConsultationPortalMock,
    requestLog: (runId) => stateOf(runId)?.log.list() ?? [],
    unattributedRequests: listener.unattributedRequests,
    receiptIds: (runId) => stateOf(runId)?.receiptIds() ?? [],
  };
}
