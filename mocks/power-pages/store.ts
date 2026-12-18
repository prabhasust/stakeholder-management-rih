// One run's state of the portal site mock (spec §3): the seeded submissions with `createdon` re-based to the run's start,
// the two fault fixtures and the record of calls received. A reset builds a new store from the seed.
import type { MockSeed } from "../shared/seed-loader";
import { SERVICE_VIEWER, viewersOf } from "./rules";

export interface Submission {
  id: string;
  /** The columns exactly as the contract names them, `createdon` included. */
  columns: Record<string, unknown>;
  createdOn: number;
  viewers: readonly string[];
}

/** PRT-05: what the mock learned of one call. Header names only; no token, no reply, no message text. */
export interface ReceivedCall {
  method: string;
  path: string;
  query: Array<[string, string]>;
  requestId: string;
  headerNames: string[];
  status: number;
}

interface SeedItem {
  itemId: string;
  sensitivity?: unknown;
  responsiblePersonId: string;
  permittedViewers: string[];
  realInterfaceForm: Record<string, unknown> & { createdonOffsetMinutes?: number };
  mockSeedForm: Record<string, unknown>;
}

const MILLISECONDS_PER_MINUTE = 60_000;

export class PortalStore {
  /** Oldest first, the order the contract asks for (PRT-03). */
  public readonly submissions: Submission[] = [];
  public readonly received: ReceivedCall[] = [];
  /** The submission the duplicate fault repeats, from the seed's duplicate fixture. */
  public duplicateSubmissionId = "";
  public malformedPayload = "";

  public constructor(seed: MockSeed, private readonly start: Date) {
    for (const item of seed.records as readonly SeedItem[]) this.load(item);
    this.submissions.sort((left, right) => left.createdOn - right.createdOn || left.id.localeCompare(right.id));
  }

  private load(item: SeedItem): void {
    const fault = item.mockSeedForm.fault;
    if (fault === "malformed") {
      this.malformedPayload = String(item.mockSeedForm.payload);
      return;
    }
    if (fault === "duplicate") {
      this.duplicateSubmissionId = String(item.mockSeedForm.srih_consultationsubmissionid);
      return;
    }
    const { createdonOffsetMinutes, ...columns } = item.realInterfaceForm;
    const createdOn = this.start.getTime() + Number(createdonOffsetMinutes) * MILLISECONDS_PER_MINUTE;
    this.submissions.push({
      id: String(columns.srih_consultationsubmissionid),
      columns: { ...columns, createdon: new Date(createdOn).toISOString() },
      createdOn,
      viewers: viewersOf(item),
    });
  }

  /** The submissions the service client may read, created at or after `since`, oldest first. */
  public readableSince(since: number): Submission[] {
    return this.submissions.filter((submission) => submission.viewers.includes(SERVICE_VIEWER) && submission.createdOn >= since);
  }

  /** The submission, or nothing when it is missing or the service may not read it: the caller cannot tell which. */
  public readable(id: string): Submission | undefined {
    return this.readableSince(Number.NEGATIVE_INFINITY).find((submission) => submission.id === id);
  }
}
