// The proxy log (FR-028, TM-13): the service, the fault, the request identifier and the status, and nothing else: no
// header value, no body, no address. It accepts only the fields the contract declares.
import { assertMatchesContract } from "../shared/contract-loader";
import type { ProxyFaultMode } from "./proxy-faults";

const CONTRACT = "specs/043-scenario-engine-and-simulation/contracts/direct-call-proxy.openapi.yaml";
const LATEST_ENTRIES = 1000;

export interface ProxyLogEntry {
  requestIdentifier: string;
  scenarioRunId?: string;
  realTime: string;
  service: string;
  fault: ProxyFaultMode;
  outcome: "forwarded" | "refused" | "fault-applied" | "upstream-unreachable";
  status: number;
}

export class ProxyLog {
  private readonly entries: ProxyLogEntry[] = [];

  /** Throws when the entry holds a field the contract does not declare, so a header or body can never be logged. */
  public record(entry: ProxyLogEntry): void {
    assertMatchesContract(CONTRACT, "ProxyLogEntry", entry);
    this.entries.push(entry);
    if (this.entries.length > LATEST_ENTRIES) this.entries.splice(0, this.entries.length - LATEST_ENTRIES);
  }

  /** Oldest first; with an identifier, only that call's entry. */
  public read(requestIdentifier?: string): ProxyLogEntry[] {
    const matching = requestIdentifier === undefined ? this.entries : this.entries.filter((entry) => entry.requestIdentifier === requestIdentifier);
    return matching.map((entry) => ({ ...entry }));
  }
}
