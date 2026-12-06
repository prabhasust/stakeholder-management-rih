// What the security monitoring mock holds for one run (data-model.md section 4). It has no seed: a run starts
// empty and fills only from what the hub sends. This copies SIM 5.2 loosely and is not the client's real product.
import { randomUUID } from "node:crypto";
import type { SecurityEvent } from "../../packages/security-domain/src/ports";
import { detailValue } from "./rules/event-detail";
import { isAdminRestrictedRead } from "./rules/admin-restricted-read";
import { isAiPermissionTestFailure } from "./rules/ai-permission-test-failure";
import { isFlowFailure } from "./rules/flow-failure";
import { isMassExport } from "./rules/mass-export";
import { isPrivilegeElevation } from "./rules/privilege-elevation";
import { findRepeatedDenialAlerts } from "./rules/repeated-denials";
import { isAccessRepair } from "./rules/access-repair";

export type AlertRule =
  | "mass_export"
  | "repeated_denials"
  | "privilege_elevation"
  | "admin_restricted_read"
  | "ai_permission_test_failure"
  | "flow_failure"
  | "access_repair";

export interface Alert {
  alertId: string;
  rule: AlertRule;
  triggeringEventIndexes: number[];
  raisedAt: string;
  channelMessage: string;
  elevationRequestId?: string;
}

export interface ReceivedField {
  field: string;
  dataClass: string;
  approved: boolean;
}

export interface ElevationSeen {
  elevationRequestId: string;
  user: string;
  startedAt?: string;
  endedAt?: string;
}

/** The classes SYS-011 may receive, as the integration catalogue lists them. */
const APPROVED_CLASSES = ["general", "security"];
/** The class of each field of the SIM 5.2 event format (FR-010). */
const DECLARED_FIELDS = ["time", "source", "type", "user", "scope", "sensitivity", "record", "result", "detail"];
const ELEVATION_TABLE = "srih_elevationrequest";
/** The status page shows the latest of each (contract: at most 50). */
const STATUS_PAGE_LIMIT = 50;

export class MonitoringState {
  private events: SecurityEvent[] = [];
  private seenKeys = new Set<string>();
  private alerts: Alert[] = [];
  private fields = new Map<string, ReceivedField>();
  private elevations = new Map<string, ElevationSeen>();

  public constructor(private readonly exportThresholdRows: number) {}

  /** Back to the empty starting state (SIM-MCK-06). */
  public reset(): void {
    this.events = [];
    this.seenKeys = new Set();
    this.alerts = [];
    this.fields = new Map();
    this.elevations = new Map();
  }

  /** Notes each field name received, even in an event the mock then refuses, so a test can see an unapproved one (SIM-MCK-10). */
  public noteFields(payload: unknown): void {
    for (const item of Array.isArray(payload) ? payload : [payload]) {
      if (typeof item !== "object" || item === null || Array.isArray(item)) continue;
      for (const name of Object.keys(item)) {
        const dataClass = DECLARED_FIELDS.includes(name) ? "security" : "unknown";
        const field = name.slice(0, 64);
        this.fields.set(field, { field, dataClass, approved: APPROVED_CLASSES.includes(dataClass) });
      }
    }
  }

  /**
   * Stores events already checked against the contract. A repeated idempotency key stores nothing new
   * and is still accepted. Returns the number of events stored.
   */
  public receive(events: readonly SecurityEvent[], idempotencyKey: string | undefined, now: Date): number {
    if (idempotencyKey !== undefined) {
      if (this.seenKeys.has(idempotencyKey)) return 0;
      this.seenKeys.add(idempotencyKey);
    }
    const firstPosition = this.events.length;
    this.events.push(...events.map((event) => structuredClone(event)));
    this.raiseAlerts(firstPosition, now);
    return events.length;
  }

  public listEvents(filter: { type?: string; user?: string; from?: number; to?: number }): SecurityEvent[] {
    return this.events.filter((event) => {
      const time = Date.parse(event.time);
      return (filter.type === undefined || event.type === filter.type)
        && (filter.user === undefined || event.user === filter.user)
        && (filter.from === undefined || time >= filter.from)
        && (filter.to === undefined || time <= filter.to);
    }).map((event) => structuredClone(event));
  }

  public listAlerts(): Alert[] {
    return structuredClone(this.alerts);
  }

  public listReceivedFields(): ReceivedField[] {
    return [...this.fields.values()];
  }

  public eventCount(): number {
    return this.events.length;
  }

  public latestAlerts(): Alert[] {
    return structuredClone(this.alerts.slice(-STATUS_PAGE_LIMIT));
  }

  public latestElevations(): ElevationSeen[] {
    return [...this.elevations.values()].slice(-STATUS_PAGE_LIMIT).map((elevation) => ({ ...elevation }));
  }

  /** Runs every rule over the events stored from `firstPosition`; an event raises at most one alert per rule. */
  private raiseAlerts(firstPosition: number, now: Date): void {
    const denialAlerts = findRepeatedDenialAlerts(this.events);
    for (let position = firstPosition; position < this.events.length; position += 1) {
      const event = this.events[position];
      this.noteElevation(event);
      if (isMassExport(event, this.exportThresholdRows)) this.raise("mass_export", [position], event, now);
      for (const positions of denialAlerts) {
        if (positions[positions.length - 1] === position) this.raise("repeated_denials", positions, event, now);
      }
      if (isPrivilegeElevation(event)) this.raise("privilege_elevation", [position], event, now);
      if (isAdminRestrictedRead(event)) this.raise("admin_restricted_read", [position], event, now);
      if (isAiPermissionTestFailure(event)) this.raise("ai_permission_test_failure", [position], event, now);
      if (isFlowFailure(event)) this.raise("flow_failure", [position], event, now);
      if (isAccessRepair(event)) this.raise("access_repair", [position], event, now);
    }
  }

  private raise(rule: AlertRule, positions: number[], event: SecurityEvent, now: Date): void {
    const alert: Alert = {
      alertId: randomUUID(),
      rule,
      triggeringEventIndexes: positions,
      raisedAt: now.toISOString(),
      // Only the rule name and identifiers: never the event's detail text (D-Q3).
      channelMessage: `SIMULATED DATA: security alert ${rule} for user ${event.user}, event ${positions.join(",")}`,
    };
    if (rule === "privilege_elevation") alert.elevationRequestId = event.record.id;
    this.alerts.push(alert);
  }

  /** Keeps the start and end of each elevation for the status page (FR-015). */
  private noteElevation(event: SecurityEvent): void {
    if (event.type !== "privilege.elevated" || event.record.table !== ELEVATION_TABLE) return;
    const step = detailValue(event.detail, "step");
    const isStart = step === "started";
    const isEnd = step === "ended" || step === "ended_early";
    if (!isStart && !isEnd) return;

    const seen = this.elevations.get(event.record.id) ?? { elevationRequestId: event.record.id, user: event.user };
    if (isStart) seen.startedAt = event.time;
    if (isEnd) seen.endedAt = event.time;
    this.elevations.set(event.record.id, seen);
  }
}
