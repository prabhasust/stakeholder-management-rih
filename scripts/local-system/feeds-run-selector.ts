// Which feeds run the policy watch read reads (F-045 FR-001, FR-017; DEC-F045-11; policy-watch-ports.md section 3).
// A `tick` from the scenario engine brings the credentials the engine was given on its own mock runs. When one of them is for the feeds
// mock (SYS-013), the read uses it, so it reads what the scenario published. With no such grant (a scheduled run, or a tick with no
// engine run) it uses the credential of the run the started system made.
// A credential is never logged and never stored here; the selector only hands one back to the connector's credential source.
// It exists only in simulated mode: a credential for any other mode comes from the connector's own secret store, not from here.
import type { RunGrant } from "../../services/background/src/domain/job";

const FEEDS_SYSTEM_ID = "SYS-013";
const PORTAL_SYSTEM_ID = "SYS-023";

export interface FeedsRunSelectorOptions {
  /** Must be "simulated": there is no engine run, and so no grant to choose, in any other mode. */
  mode: string;
  /** The credential of the feeds run the started system made. */
  startedSystemCredential: () => Promise<string>;
  /** The credential of the portal run the started system made (F-045 T075). Without it no receipt can be read. */
  startedSystemPortalCredential?: () => Promise<string>;
  /**
   * The grants of the engine runs that are active now, empty or absent when there is none (a showcase run has one). Read at each call, never kept,
   * so a run that ends stops being tried at once.
   */
  activeEngineRunGrants?: () => readonly RunGrant[];
}

/** One way to get a credential, asked at the moment of a call and never held. */
export type CredentialGetter = () => Promise<string>;

export class FeedsRunSelector {
  constructor(private readonly options: FeedsRunSelectorOptions) {
    if (options.mode !== "simulated") throw new Error("The feeds run selector is built in simulated mode only.");
  }

  /** The engine run's feeds grant when the tick carries one, else the started system's own credential. */
  public async feedsCredential(grants?: readonly RunGrant[]): Promise<string> {
    const grant = grants?.find((candidate) => candidate.systemId === FEEDS_SYSTEM_ID);
    return grant ? grant.credential : this.options.startedSystemCredential();
  }

  /**
   * The CON-16 credentials to try for one receipt, in order (ADR-F045-04, DEC-F045-24). In the started system there is exactly one: the started system's portal
   * run, so a receipt costs one call. Only while an engine run is active (a showcase) the engine runs' SYS-023 grants follow it, one per run, and the caller
   * stops at the first that holds the receipt, so a receipt costs at most 1 + k calls for k active engine runs.
   */
  public portalCredentials(): readonly CredentialGetter[] {
    const started = this.options.startedSystemPortalCredential;
    if (started === undefined) return [];
    const engineGrants = (this.options.activeEngineRunGrants?.() ?? []).filter((grant) => grant.systemId === PORTAL_SYSTEM_ID);
    return [started, ...engineGrants.map((grant) => async () => grant.credential)];
  }
}
