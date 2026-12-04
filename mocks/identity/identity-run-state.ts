// What the identity mock holds for one run (FR-022, FR-036): users, groups, memberships, authorization codes,
// sign-in sessions, the signing keys and the request log. A reset rebuilds all of it from the seed.
import { randomBytes } from "node:crypto";
import type { IdentitySeed, SeedGroup, SeedMembership, SeedTenant, SeedUser, TenantKey } from "./identity-seed";
import { SigningKeys } from "./signing-keys";

const CODE_LIFETIME_MILLISECONDS = 5 * 60 * 1000;
const SIGN_IN_REQUEST_LIFETIME_MILLISECONDS = 10 * 60 * 1000;
const REQUEST_LOG_LIMIT = 100;

/** A validated authorize request, kept until the page is submitted. */
export interface SignInRequest {
  tenantKey: TenantKey;
  clientId: string;
  redirectUri: string;
  scope: string;
  state: string;
  nonce?: string;
  codeChallenge: string;
  responseMode: "query" | "fragment";
  requestIdentifier: string;
}

/** A code waiting to be redeemed. */
export interface IssuedCode {
  userId: string;
  tenantKey: TenantKey;
  clientId: string;
  redirectUri: string;
  scope: string;
  nonce?: string;
  codeChallenge: string;
  expiresAt: number;
}

export interface RequestLogEntry {
  requestIdentifier: string;
  operationId: string;
  outcome: string;
  /** Present on a refused sign-in (FR-011). Never the account name or mail address. */
  errorCode?: number;
}

/** One directory step (contract `DirectoryChange`): a group exactly when a membership changes. */
export interface DirectoryChange {
  directoryObjectId: string;
  change: "enable_account" | "disable_account" | "add_membership" | "remove_membership";
  groupId?: string;
}

/** The contract's `DirectoryChangeResult`: the account as it stands after the step. */
export interface DirectoryChangeResult {
  applied: boolean;
  directoryObjectId: string;
  change: DirectoryChange["change"];
  accountEnabled: boolean;
  groupIds: string[];
  /** The run's simulated time. */
  appliedAt: string;
}

export type DirectoryChangeOutcome =
  | { kind: "unknown_user" }
  | { kind: "unknown_group" }
  | { kind: "ok"; value: DirectoryChangeResult };

export interface AccountDates {
  joinedAt: string | null;
  leftAt: string | null;
}

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** The start time moved by a whole number of days, or null when the seed has no offset. */
function rebase(start: Date, offsetDays: number | null): string | null {
  return offsetDays === null ? null : new Date(start.getTime() + offsetDays * MILLISECONDS_PER_DAY).toISOString();
}

export class IdentityRunState {
  public users: SeedUser[] = [];
  public groups: SeedGroup[] = [];
  public memberships: SeedMembership[] = [];
  public readonly keys = new SigningKeys();
  private readonly signInRequests = new Map<string, SignInRequest & { expiresAt: number }>();
  private readonly codes = new Map<string, IssuedCode>();
  private readonly sessions = new Map<string, { userId: string; tenantKey: TenantKey }>();
  private readonly requestLog: RequestLogEntry[] = [];

  private dates = new Map<string, AccountDates>();

  public constructor(private readonly seed: IdentitySeed, private readonly now: () => Date = () => new Date()) {
    this.loadFromSeed();
  }

  private loadFromSeed(): void {
    // Copies, so changes made during a run never reach the seed.
    this.users = this.seed.users.map((user) => ({ ...user }));
    this.groups = this.seed.groups.map((group) => ({ ...group }));
    this.memberships = this.seed.memberships.map((membership) => ({ ...membership }));
    // The seed holds days from T; T is the simulation time now (FR-027, SYN-TIM-01).
    const start = this.now();
    this.dates = new Map(this.users.map((user) => [user.id, {
      joinedAt: rebase(start, user.joinedOffsetDays),
      leftAt: rebase(start, user.leftOffsetDays),
    }]));
  }

  /** When an account joined and left, as dates counted from the simulation time at start. `null` when it did not. */
  public accountDates(userId: string): AccountDates {
    return this.dates.get(userId) ?? { joinedAt: null, leftAt: null };
  }

  /** Back to the seed: data restored, codes, sessions and log emptied, new keys (old tokens fail). */
  public reset(): void {
    this.loadFromSeed();
    this.signInRequests.clear();
    this.codes.clear();
    this.sessions.clear();
    this.requestLog.length = 0;
    this.keys.rotate();
  }

  public get packVersion(): string { return this.seed.packVersion; }
  public get nameScreeningStatus(): IdentitySeed["nameScreeningStatus"] { return this.seed.nameScreeningStatus; }

  public tenant(tenantKey: TenantKey): SeedTenant {
    const tenant = this.seed.tenants.find((candidate) => candidate.tenantKey === tenantKey);
    if (!tenant) throw new Error(`The seed has no tenant ${tenantKey}.`);
    return tenant;
  }

  public findUserByPrincipalName(userPrincipalName: string): SeedUser | undefined {
    return this.users.find((user) => user.userPrincipalName === userPrincipalName);
  }

  public findUserById(id: string): SeedUser | undefined {
    return this.users.find((user) => user.id === id);
  }

  /** The groups a user belongs to, as the `groups` claim carries them. */
  public groupIdsOf(userId: string): string[] {
    return this.memberships.filter((membership) => membership.memberObjectId === userId).map((membership) => membership.groupObjectId);
  }

  // --- Changes a test can make during a run, to prove a reset undoes them ---

  public setAccountEnabled(userId: string, accountEnabled: boolean): void {
    const user = this.findUserById(userId);
    if (user) user.accountEnabled = accountEnabled;
  }

  /**
   * Applies one joiner, mover or leaver step (F-009 FR-014, contract `applyDirectoryChange`). A change already in
   * effect changes nothing and says `applied: false`, so a duplicate counts once. A reset undoes every change, because
   * the users and memberships are copies rebuilt from the seed.
   */
  public applyDirectoryChange(change: DirectoryChange): DirectoryChangeOutcome {
    const user = this.findUserById(change.directoryObjectId);
    if (!user) return { kind: "unknown_user" };
    if (change.groupId !== undefined && !this.groups.some((group) => group.id === change.groupId)) return { kind: "unknown_group" };

    const applied = this.applyStep(user, change);
    return {
      kind: "ok",
      value: {
        applied,
        directoryObjectId: user.id,
        change: change.change,
        accountEnabled: user.accountEnabled,
        groupIds: this.groupIdsOf(user.id).sort(),
        appliedAt: this.now().toISOString(),
      },
    };
  }

  /** Makes the change and returns whether anything changed. */
  private applyStep(user: SeedUser, change: DirectoryChange): boolean {
    const isMember = (groupId: string) =>
      this.memberships.some((membership) => membership.memberObjectId === user.id && membership.groupObjectId === groupId);
    switch (change.change) {
      case "enable_account":
      case "disable_account": {
        const wanted = change.change === "enable_account";
        if (user.accountEnabled === wanted) return false;
        user.accountEnabled = wanted;
        return true;
      }
      case "add_membership": {
        const groupId = change.groupId as string;
        if (isMember(groupId)) return false;
        this.memberships.push({ groupObjectId: groupId, memberObjectId: user.id });
        return true;
      }
      case "remove_membership": {
        const groupId = change.groupId as string;
        if (!isMember(groupId)) return false;
        this.memberships = this.memberships.filter((membership) => !(membership.memberObjectId === user.id && membership.groupObjectId === groupId));
        return true;
      }
    }
  }

  public removeUser(userId: string): void {
    this.users = this.users.filter((user) => user.id !== userId);
    this.memberships = this.memberships.filter((membership) => membership.memberObjectId !== userId);
  }

  public removeGroup(groupId: string): void {
    this.groups = this.groups.filter((group) => group.id !== groupId);
    this.memberships = this.memberships.filter((membership) => membership.groupObjectId !== groupId);
  }

  // --- Sign-in requests, codes and sessions ---

  public saveSignInRequest(request: SignInRequest): string {
    const handle = randomBytes(24).toString("base64url");
    this.signInRequests.set(handle, { ...request, expiresAt: Date.now() + SIGN_IN_REQUEST_LIFETIME_MILLISECONDS });
    return handle;
  }

  public findSignInRequest(handle: string): SignInRequest | undefined {
    const found = this.signInRequests.get(handle);
    if (!found || found.expiresAt < Date.now()) return undefined;
    return found;
  }

  public issueCode(code: Omit<IssuedCode, "expiresAt">): string {
    const value = randomBytes(32).toString("base64url");
    this.codes.set(value, { ...code, expiresAt: Date.now() + CODE_LIFETIME_MILLISECONDS });
    return value;
  }

  /** A code works once: taking it removes it. Returns undefined for an unknown, used or expired code. */
  public takeCode(value: string): IssuedCode | undefined {
    const found = this.codes.get(value);
    this.codes.delete(value);
    if (!found || found.expiresAt < Date.now()) return undefined;
    return found;
  }

  public startSession(userId: string, tenantKey: TenantKey): string {
    const sessionId = randomBytes(24).toString("base64url");
    this.sessions.set(sessionId, { userId, tenantKey });
    return sessionId;
  }

  public findSession(sessionId: string): { userId: string; tenantKey: TenantKey } | undefined {
    return this.sessions.get(sessionId);
  }

  public endSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  // --- Request log (FR-011, SIM-MCK-07) ---

  public record(entry: RequestLogEntry): void {
    this.requestLog.push(entry);
    if (this.requestLog.length > REQUEST_LOG_LIMIT) this.requestLog.splice(0, this.requestLog.length - REQUEST_LOG_LIMIT);
  }

  public readRequestLog(): RequestLogEntry[] {
    return this.requestLog.map((entry) => ({ ...entry }));
  }
}
