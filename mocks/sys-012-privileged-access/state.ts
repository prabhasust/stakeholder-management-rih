// What the privileged access mock holds for one run (data-model.md section 5). It has no seed: a run starts
// empty, the groups are set up by the test, and time moves only with the run's clock. This copies SIM 5.3
// loosely and is not the client's real product.
import {
  approvalRefusal,
  isPamFaultMode,
  mayDeny,
  type Groups,
  type PamFaultMode,
  type ToolRefusal,
} from "./approval-rules";

export type ToolRequestState = "awaiting_approval" | "approved" | "denied" | "lapsed" | "ended";
export type RemovalOutcome = "not_due" | "done" | "failed";

export interface StoredRequest {
  id: string;
  user: string;
  role: string;
  /** Held, never returned by any route. */
  reason: string;
  minutes: number;
  submittedAt: Date;
  state: ToolRequestState;
  approverId?: string;
  approverGroups?: string[];
  decidedAt?: Date;
  removal: RemovalOutcome;
}

export interface Attempt {
  attemptId: string;
  requestId: string;
  approverId: string;
  at: Date;
  accepted: boolean;
  refusal?: ToolRefusal;
}

export interface ReceivedField {
  field: string;
  dataClass: string;
  approved: boolean;
}

const MINUTE = 60_000;
/** Every field of the contract's request bodies is class `security`; the catalogue lists it for SYS-012. */
const DECLARED_FIELDS = ["user", "role", "reason", "minutes", "approverId", "mode", "approverGroupId", "approverMembers", "supportGroupId", "supportMembers"];
const APPROVED_CLASSES = ["security"];
const STATUS_ATTEMPT_LIMIT = 200;

export type Decision =
  | { kind: "approved"; request: StoredRequest }
  /** The tool acknowledged the approval and it never took effect (`approval_never_arrives`). */
  | { kind: "dropped"; request: StoredRequest }
  | { kind: "refused"; refusal: ToolRefusal }
  | { kind: "conflict" };

export type DenyDecision = { kind: "denied"; request: StoredRequest } | { kind: "forbidden" } | { kind: "conflict" };

/**
 * F-009 (FR-027, R-06): a change the elevation makes to the support group, told to whoever listens (the local
 * landscape bridges it to the identity mock, mock to mock). Ids only.
 */
export interface SupportGroupChange {
  user: string;
  supportGroupId: string;
  change: "add_membership" | "remove_membership";
}

export class PamState {
  /** Called after an approval adds the requester, and after a finish removes them; never when removal fails. */
  public constructor(private readonly onSupportGroupChange?: (change: SupportGroupChange) => void) {}

  private requests = new Map<string, StoredRequest>();
  private idsByKey = new Map<string, string>();
  private attempts: Attempt[] = [];
  /** The order requests were created or changed, as ids. The read cursor is a position in this list, never a time. */
  private changes: string[] = [];
  private roster: { approverGroupId?: string; approverMembers: string[]; supportGroupId?: string; supportMembers: string[] } = {
    approverMembers: [],
    supportMembers: [],
  };
  /** The people an approval has added to the support group and no end has yet removed (FR-006). */
  private elevatedMembers = new Set<string>();
  private fields = new Map<string, ReceivedField>();
  private issuedCursors = new Set<string>();
  private generation = 0;
  private counter = 0;
  public faultMode: PamFaultMode = "none";

  /** Back to the empty starting state. Cursors issued so far are no longer accepted (SIM-MCK-06, TS-CUR-02). */
  public reset(): void {
    this.requests = new Map();
    this.idsByKey = new Map();
    this.attempts = [];
    this.changes = [];
    this.roster = { approverMembers: [], supportMembers: [] };
    this.elevatedMembers = new Set();
    this.fields = new Map();
    this.issuedCursors = new Set();
    this.generation += 1;
    this.faultMode = "none";
  }

  public setFaultMode(mode: unknown): boolean {
    if (!isPamFaultMode(mode)) return false;
    this.faultMode = mode;
    return true;
  }

  public setGroups(groups: { approverGroupId: string; approverMembers: string[]; supportGroupId: string; supportMembers: string[] }): void {
    this.roster = {
      approverGroupId: groups.approverGroupId,
      approverMembers: [...groups.approverMembers],
      supportGroupId: groups.supportGroupId,
      supportMembers: [...groups.supportMembers],
    };
  }

  /** Notes each field name received, even in a body the mock then refuses, so a test can see an unapproved one (SIM-MCK-10). */
  public noteFields(payload: unknown): void {
    if (typeof payload !== "object" || payload === null || Array.isArray(payload)) return;
    for (const name of Object.keys(payload)) {
      const dataClass = DECLARED_FIELDS.includes(name) ? "security" : "unknown";
      const field = name.slice(0, 64);
      this.fields.set(field, { field, dataClass, approved: APPROVED_CLASSES.includes(dataClass) });
    }
  }

  public listReceivedFields(): ReceivedField[] {
    return [...this.fields.values()];
  }

  /** Time passes: an unanswered request lapses at S + M and an approved one ends at its decision time + M. */
  public advance(now: Date): void {
    for (const request of this.requests.values()) {
      if (request.state === "awaiting_approval" && now.getTime() >= request.submittedAt.getTime() + request.minutes * MINUTE) {
        request.state = "lapsed";
        this.changes.push(request.id);
      } else if (request.state === "approved" && request.decidedAt && now.getTime() >= request.decidedAt.getTime() + request.minutes * MINUTE) {
        this.finish(request);
      }
    }
  }

  /** The same key returns the request already made, so a repeated call stores one (idempotency). */
  public create(
    body: { user: string; role: string; reason: string; minutes: number },
    idempotencyKey: string | undefined,
    now: Date,
  ): StoredRequest {
    const existingId = idempotencyKey === undefined ? undefined : this.idsByKey.get(idempotencyKey);
    const existing = existingId === undefined ? undefined : this.requests.get(existingId);
    if (existing) return existing;

    this.counter += 1;
    const id = idempotencyKey === undefined ? `pam-${this.generation}-${this.counter}` : `pam-${idempotencyKey}`.slice(0, 64);
    const request: StoredRequest = { id, ...body, submittedAt: now, state: "awaiting_approval", removal: "not_due" };
    this.requests.set(id, request);
    if (idempotencyKey !== undefined) this.idsByKey.set(idempotencyKey, id);
    this.changes.push(id);
    return request;
  }

  public find(id: string): StoredRequest | undefined {
    return this.requests.get(id);
  }

  /** An approval by the client approver in the tool. Every attempt is logged with its own `attemptId`. */
  public approve(request: StoredRequest, approverId: string, now: Date): Decision {
    // A lapsed request can still be approved, but only when the check is off: that is the late approval the hub must refuse itself.
    if (request.state !== "awaiting_approval" && request.state !== "lapsed") return { kind: "conflict" };

    const checkIsOff = this.faultMode === "approval_check_off";
    const refusal = checkIsOff ? undefined : approvalRefusal(
      { approverId, requesterId: request.user, submittedAt: request.submittedAt, minutes: request.minutes, at: now },
      this.groups(),
    );
    if (refusal) {
      this.logAttempt(request, approverId, now, false, refusal);
      return { kind: "refused", refusal };
    }
    if (this.faultMode === "approval_never_arrives") return { kind: "dropped", request };

    this.logAttempt(request, approverId, now, true);
    request.state = "approved";
    request.approverId = approverId;
    request.approverGroups = this.groupsOf(approverId);
    request.decidedAt = now;
    if (this.roster.supportGroupId !== undefined) {
      this.elevatedMembers.add(request.user);
      this.onSupportGroupChange?.({ user: request.user, supportGroupId: this.roster.supportGroupId, change: "add_membership" });
    }
    this.changes.push(request.id);
    return { kind: "approved", request };
  }

  public deny(request: StoredRequest, approverId: string, now: Date): DenyDecision {
    if (request.state !== "awaiting_approval") return { kind: "conflict" };
    if (this.faultMode !== "approval_check_off" && !mayDeny(approverId, this.groups())) {
      this.logAttempt(request, approverId, now, false, "approver_not_in_approver_group");
      return { kind: "forbidden" };
    }
    request.state = "denied";
    request.approverId = approverId;
    request.approverGroups = this.groupsOf(approverId);
    request.decidedAt = now;
    this.changes.push(request.id);
    return { kind: "denied", request };
  }

  /** Ends an active elevation now. Returns false when it is not active. */
  public end(request: StoredRequest): boolean {
    if (request.state !== "approved") return false;
    this.finish(request);
    return true;
  }

  public supportGroupMembersNow(): string[] {
    return [...this.elevatedMembers];
  }

  public latestAttempts(): Attempt[] {
    return this.attempts.slice(-STATUS_ATTEMPT_LIMIT);
  }

  /** The position a cursor, page token or the very start means; undefined for one this mock did not issue. */
  public positionOf(cursor: string | null): number | undefined {
    if (cursor === null) return 0;
    if (!this.issuedCursors.has(cursor)) return undefined;
    return Number(cursor.slice(cursor.lastIndexOf(".") + 1));
  }

  /**
   * Requests changed after `from` in the order the changes were recorded, one entry per request, at most `pageSize`.
   * `next` is the cursor for the position reached, and `more` says whether the log goes further.
   */
  public requestsChangedAfter(from: number, pageSize: number): { items: StoredRequest[]; next: string; more: boolean } {
    const items: StoredRequest[] = [];
    let position = from;
    while (position < this.changes.length && items.length < pageSize) {
      const request = this.requests.get(this.changes[position]);
      if (request && !items.includes(request)) items.push(request);
      position += 1;
    }
    return { items, next: this.issue(position), more: position < this.changes.length };
  }

  /** Refused attempts only, from `from`, in the order recorded. The cursor counts every attempt, refused or not. */
  public refusedAttemptsAfter(from: number, pageSize: number): { items: Attempt[]; next: string; more: boolean } {
    const items: Attempt[] = [];
    let position = from;
    while (position < this.attempts.length && items.length < pageSize) {
      if (!this.attempts[position].accepted) items.push(this.attempts[position]);
      position += 1;
    }
    return { items, next: this.issue(position), more: position < this.attempts.length };
  }

  private groups(): Groups {
    return {
      approverGroupId: this.roster.approverGroupId,
      approverMembers: this.roster.approverMembers,
      supportGroupId: this.roster.supportGroupId,
      supportMembers: [...this.roster.supportMembers, ...this.elevatedMembers],
    };
  }

  private groupsOf(person: string): string[] {
    const groups: string[] = [];
    if (this.roster.approverGroupId !== undefined && this.roster.approverMembers.includes(person)) groups.push(this.roster.approverGroupId);
    const inSupport = this.roster.supportMembers.includes(person) || this.elevatedMembers.has(person);
    if (this.roster.supportGroupId !== undefined && inSupport) groups.push(this.roster.supportGroupId);
    return groups;
  }

  /** The elevation is over. Removal takes the requester out of the support group unless `removal_fails` is set. */
  private finish(request: StoredRequest): void {
    request.state = "ended";
    if (this.faultMode === "removal_fails") {
      request.removal = "failed";
    } else {
      request.removal = "done";
      this.elevatedMembers.delete(request.user);
      if (this.roster.supportGroupId !== undefined) {
        this.onSupportGroupChange?.({ user: request.user, supportGroupId: this.roster.supportGroupId, change: "remove_membership" });
      }
    }
    this.changes.push(request.id);
  }

  private logAttempt(request: StoredRequest, approverId: string, at: Date, accepted: boolean, refusal?: ToolRefusal): void {
    this.counter += 1;
    const attempt: Attempt = { attemptId: `attempt-${this.generation}-${this.counter}`, requestId: request.id, approverId, at, accepted };
    if (refusal) attempt.refusal = refusal;
    this.attempts.push(attempt);
  }

  /** A cursor is the generation and the position. Only one issued here is accepted back (D-CUR). */
  private issue(position: number): string {
    const cursor = `c${this.generation}.${position}`;
    this.issuedCursors.add(cursor);
    return cursor;
  }
}
