// Fixed mock persona and credential behavior for FR-010 and FR-011.
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolveSeededUserId, seededUsers } from "../../data/synthetic/seeded-users";

export interface MockPersona {
  personaId: string;
  scope: string[];
  sensitivity: "synthetic";
  displayName: "SIMULATED DATA";
}

export interface MockCredential {
  credential: string;
  personaId: string;
  runId: string;
  expiresAt: number;
  scope: string[];
  sensitivity: "synthetic";
}

const FIXED_PERSONAS: readonly MockPersona[] = [
  {
    personaId: "MOCK-READONLY-PERSONA",
    scope: ["stakeholder:read"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  {
    personaId: "MOCK-TEST-PERSONA",
    scope: ["stakeholder:read", "interaction:read"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-012: the identity the background service uses against the flows mock (CON-09, SYS-007).
  // Added here so later features find it; the flows mock reads its scope from this entry.
  {
    personaId: "MOCK-BACKGROUND-SERVICE-PERSONA",
    scope: ["flows:run", "flows:read"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-006: the BFF's backend service identity against the records mock (constitution 1.2.0 P6, DEC-F006-20).
  // It may append an access log entry and count records by scope and sensitivity, nothing else.
  {
    personaId: "MOCK-RECORDS-SERVICE-PERSONA",
    scope: ["access-log:create", "records:count"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-014 (RS-18, ADR-F014-03): the directory sync's identity. It may upsert an internal person by hub user, nothing else.
  {
    personaId: "MOCK-RECORDS-DIRECTORY-SYNC-PERSONA",
    scope: ["internal-person:upsert"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-014 (RS-19, DEC-F014-13): the audit call context of CON-08's contract tests. It may read a change history with
  // its earlier and new values, nothing else. No user route and no product code is given its token.
  {
    personaId: "MOCK-RECORDS-AUDIT-PERSONA",
    scope: ["history-values:read"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-021 (RS-23, DEC-F021-01 option A narrowed): the background service's commitment reminder check. It may read the
  // listed commitment facts, the informed people, the reminder setting and, for a general commitment only, the title.
  {
    personaId: "MOCK-RECORDS-REMINDER-CHECK-PERSONA",
    scope: ["commitment-reminders:read"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-032 (RS-48, RS-49, RS-51; T021): the background service's notification job. It reads the listed columns of the rows it
  // works on and of the recipients' Teams choices, claims a row, and raises the commitment reminders. No delete, no other table.
  {
    personaId: "MOCK-RECORDS-NOTIFICATION-JOB-PERSONA",
    scope: ["notifications:job"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-037 (CR-F037-01, ADR-F037-02): the identity CON-15 uses against the public feeds mock. It may read the three
  // feeds and nothing on the consultation portal.
  {
    personaId: "MOCK-FEEDS-SERVICE-PERSONA",
    scope: ["public-feeds:read"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-037 (CR-F037-01, ADR-F037-02): the identity CON-16 uses against the consultation portal mock. It may read a
  // receipt and nothing else; it can never lodge (FR-006).
  {
    personaId: "MOCK-PORTAL-SERVICE-PERSONA",
    scope: ["submission-receipt:read"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-045 (RS-W1 to RS-W6, CR-F045-02, ADR-F045-01): the policy watch read, a listed least-permission service identity. It
  // reads and writes watch items and its own read position, and nothing else.
  {
    personaId: "MOCK-RECORDS-POLICY-WATCH-PERSONA",
    scope: ["watch-items:write", "watch-read-position:write"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
  // F-020 (RS-28, DEC-F020-02): the AI Suggestion log writer. It creates log rows and sets each row's outcome once, and does
  // nothing else; a user token never writes the log. Its connector side is built at T035 and T047.
  {
    personaId: "MOCK-RECORDS-AI-LOG-WRITER-PERSONA",
    scope: ["ai-suggestion-log:write"],
    sensitivity: "synthetic",
    displayName: "SIMULATED DATA",
  },
];

/** The persona id of CON-15's service identity against the public feeds mock (F-037). */
export const FEEDS_SERVICE_PERSONA_ID = "MOCK-FEEDS-SERVICE-PERSONA";

/** The persona id of CON-16's service identity against the consultation portal mock (F-037). */
export const PORTAL_SERVICE_PERSONA_ID = "MOCK-PORTAL-SERVICE-PERSONA";

/** The persona id of the records mock's backend service identity (F-006). */
export const RECORDS_SERVICE_PERSONA_ID = "MOCK-RECORDS-SERVICE-PERSONA";

/** The persona id of the directory sync against the records mock (F-014, `records-directory-sync`, RS-18). */
export const RECORDS_DIRECTORY_SYNC_PERSONA_ID = "MOCK-RECORDS-DIRECTORY-SYNC-PERSONA";

/** The persona id of the audit call context against the records mock (F-014, `records-audit`, RS-19). */
export const RECORDS_AUDIT_PERSONA_ID = "MOCK-RECORDS-AUDIT-PERSONA";

/** The persona id of the commitment reminder check against the records mock (F-021, `records-reminder-check`, RS-23). */
export const RECORDS_REMINDER_CHECK_PERSONA_ID = "MOCK-RECORDS-REMINDER-CHECK-PERSONA";

/** The persona id of the notification job against the records mock (F-032, `records-notification-job`, RS-48, RS-49, RS-51). */
export const RECORDS_NOTIFICATION_JOB_PERSONA_ID = "MOCK-RECORDS-NOTIFICATION-JOB-PERSONA";

/** The persona id of the policy watch read against the records mock (F-045, `policy-watch-read`, RS-W1). */
export const RECORDS_POLICY_WATCH_PERSONA_ID = "MOCK-RECORDS-POLICY-WATCH-PERSONA";

/** The persona id of the AI Suggestion log writer against the records mock (F-020, `ai-suggestion-log-writer`, RS-28). */
export const RECORDS_AI_LOG_WRITER_PERSONA_ID = "MOCK-RECORDS-AI-LOG-WRITER-PERSONA";

/**
 * The id the records mock writes as `createdby` of an entry its backend service identity creates. The overlay contract
 * types `_createdby_value` as a uuid (AccessLogEntryRow), so the writer is this fixed synthetic uuid, not the persona id.
 */
export const RECORDS_SERVICE_WRITER_ID = "00000000-0000-4000-8000-00000000f006";

type Level = "general" | "sensitive" | "restricted";
type TeamScope = "network" | "retail-facing";

/**
 * A synthetic hub user the records mock judges access for (data-model §6, §11). Its `personaId` is its hub user id.
 * Test configuration, not a product decision (F-006).
 */
export interface SeededHubUser {
  personaId: string;
  scopes: TeamScope[];
  /** Per team scope the user holds. */
  clearance: Partial<Record<TeamScope, Level>>;
  hubWideClearance: Level;
  holdsColumnProfile: boolean;
  /** The hub groups the user is in (`sys-001`, T046). The records mock works out the user's roles from them. */
  groupIds: string[];
  displayName: "SIMULATED DATA";
}

// The users come from the pack side (the loader of the generated seeded-hub-users.json), so the seed's viewer
// lists and the mock's user list cannot drift apart. Read on first use, so the generator can import this module.
let seededHubUsers: readonly SeededHubUser[] | undefined;

function loadedSeededHubUsers(): readonly SeededHubUser[] {
  seededHubUsers ??= seededUsers().map((user) => ({
    personaId: user.hubUserId,
    scopes: [...user.scopes],
    clearance: { ...user.clearance },
    hubWideClearance: user.hubWideClearance,
    holdsColumnProfile: user.holdsColumnProfile,
    groupIds: [...user.groupIds],
    displayName: "SIMULATED DATA" as const,
  }));
  return seededHubUsers;
}

const copyOf = (user: SeededHubUser): SeededHubUser => ({ ...user, scopes: [...user.scopes], clearance: { ...user.clearance }, groupIds: [...user.groupIds] });

/** Returns copies of the seeded hub users (the 44 of the identity seed; never an alias). */
export function listSeededUsers(): SeededHubUser[] {
  return loadedSeededHubUsers().map(copyOf);
}

/**
 * Returns one seeded hub user, found by its hub user id or by an alias id (SEED-USER-00n, T031 (c)); nothing for any
 * other id, so an unknown persona is still refused.
 */
export function findSeededUser(personaId: string): SeededHubUser | undefined {
  const hubUserId = resolveSeededUserId(personaId);
  const user = hubUserId === undefined ? undefined : loadedSeededHubUsers().find((candidate) => candidate.personaId === hubUserId);
  return user ? copyOf(user) : undefined;
}

const SIMULATION_CAST_PATH = "data/synthetic/generated/simulation/simulation-cast.json";

interface SimulationCastPersonas {
  people: Array<{ personaId: string; scope: string }>;
  probe: { serviceIdentity: { personaId: string; scope: string } };
}

let simulationPersonas: readonly MockPersona[] | undefined;

/** Personas of the simulation cast: each invented person and the retail-side probe identity (FR-009, FR-023). */
function loadSimulationPersonas(): readonly MockPersona[] {
  if (simulationPersonas) return simulationPersonas;
  if (!existsSync(SIMULATION_CAST_PATH)) return [];
  const cast = JSON.parse(readFileSync(SIMULATION_CAST_PATH, "utf8")) as SimulationCastPersonas;
  const entries = [...cast.people, cast.probe.serviceIdentity];
  simulationPersonas = entries.map((entry) => ({
    personaId: entry.personaId,
    scope: [entry.scope],
    sensitivity: "synthetic" as const,
    displayName: "SIMULATED DATA" as const,
  }));
  return simulationPersonas;
}

/** Returns a fixed persona from the approved synthetic set, or from the simulation cast. */
export function findFixedPersona(personaId: string): MockPersona | undefined {
  return FIXED_PERSONAS.find((persona) => persona.personaId === personaId)
    ?? loadSimulationPersonas().find((persona) => persona.personaId === personaId);
}

/** Issues an opaque credential that only works for one run and mock service. */
export function issueMockCredential(personaId: string, runId: string, nowMilliseconds = Date.now()): MockCredential {
  const fixedPersona = findFixedPersona(personaId);
  const seededUser = findSeededUser(personaId);
  if (!fixedPersona && !seededUser) throw new Error("Unknown synthetic persona");
  return {
    credential: `MOCK-TOKEN-${randomUUID()}`,
    personaId,
    runId,
    expiresAt: nowMilliseconds + 60 * 60 * 1000,
    scope: fixedPersona ? [...fixedPersona.scope] : [...seededUser!.scopes],
    sensitivity: "synthetic",
  };
}

/** Refuses any credential that is not run-bound and mock-prefixed. */
export function isMockCredentialAccepted(
  credential: string | undefined,
  personaId: string,
  runId: string,
  issuedCredential?: MockCredential,
  nowMilliseconds = Date.now(),
): boolean {
  if (!credential?.startsWith("MOCK-TOKEN-")) return false;
  if (!issuedCredential) return false;
  return issuedCredential.credential === credential
    && issuedCredential.personaId === personaId
    && issuedCredential.runId === runId
    && issuedCredential.expiresAt >= nowMilliseconds;
}

export interface SyntheticMockRecord {
  scope?: string[];
  sensitivity?: "synthetic";
  [key: string]: unknown;
}

export interface ItemWithViewers {
  permittedViewers?: readonly string[];
  [key: string]: unknown;
}

/**
 * Access copy for the audit mock (SIM-MCK-16): an item goes only to a persona it names.
 * An item that names nobody goes to nobody, so a missing list fails closed.
 */
export function filterByPermittedViewers<T extends ItemWithViewers>(items: readonly T[], personaId: string): T[] {
  return items.filter((item) => item.permittedViewers?.includes(personaId) === true);
}

/** Filters records by the synthetic persona scope and sensitivity carried in the credential. */
export function filterMockRecords<T extends SyntheticMockRecord>(
  records: readonly T[],
  credential: MockCredential,
): T[] {
  return records.filter((record) => {
    if (record.sensitivity !== undefined && record.sensitivity !== credential.sensitivity) return false;
    if (!record.scope) return false;
    return record.scope.every((scope) => credential.scope.includes(scope));
  });
}
