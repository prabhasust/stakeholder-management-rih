// Settings for the background service (FR-002, D-Q2, D-A09, DEC-F012-06).
// Everything that differs between environments is read here, from environment variables.
import type { Schedule, TriggerRule } from "./domain/job";

export type EnvironmentProfile = "simulation" | "ust-pilot" | "client";
export type ConnectorModeSetting = "simulated" | "sandbox" | "live";

export interface Settings {
  /** Absent when ENVIRONMENT_PROFILE is not set. An unset profile is treated as a client environment. */
  environmentProfile?: EnvironmentProfile;
  isClientEnvironment: boolean;
  /** The rule in force. It is `client` unless a simulation or UST pilot profile names `simulation`. */
  triggerRule: TriggerRule;
  /** What JOB_TRIGGER_RULE asked for, so start-up can refuse `simulation` in a client environment (T-21). */
  requestedTriggerRule?: TriggerRule;
  controlPort: number;
  rateLimitPerMinute: number;
  syntheticTestJobSchedule: Schedule;
  connectorModes: { "CON-09": ConnectorModeSetting };
  con09BaseUrl?: string;
}

const PROFILES: readonly EnvironmentProfile[] = ["simulation", "ust-pilot", "client"];
const RULES: readonly TriggerRule[] = ["simulation", "client"];
const MODES: readonly ConnectorModeSetting[] = ["simulated", "sandbox", "live"];

/** Reads settings from an environment map and refuses a value it does not know. */
export function loadSettings(env: Record<string, string | undefined>): Settings {
  const environmentProfile = readChoice(env, "ENVIRONMENT_PROFILE", PROFILES);
  const requestedTriggerRule = readChoice(env, "JOB_TRIGGER_RULE", RULES);
  const isClientEnvironment = environmentProfile === undefined || environmentProfile === "client";

  // A client environment, or an unset profile, is always rule `client`; the request is kept so main.ts can refuse it.
  const triggerRule: TriggerRule = isClientEnvironment ? "client" : (requestedTriggerRule ?? "client");

  return {
    environmentProfile,
    isClientEnvironment,
    triggerRule,
    requestedTriggerRule,
    controlPort: readInteger(env, "JOB_CONTROL_PORT", 3100),
    rateLimitPerMinute: readInteger(env, "JOB_CONTROL_RATE_LIMIT_PER_MINUTE", 60),
    syntheticTestJobSchedule: parseSchedule(
      env.SYNTHETIC_TEST_JOB_ANCHOR ?? "2026-01-01T00:00:00Z",
      readInteger(env, "SYNTHETIC_TEST_JOB_EVERY_MINUTES", 60),
    ),
    connectorModes: { "CON-09": readChoice(env, "CON09_MODE", MODES) ?? "simulated" },
    con09BaseUrl: env.CON09_BASE_URL,
  };
}

/** A schedule is an anchor time and a whole number of minutes from 1 to 10080 (research R-03). */
export function parseSchedule(anchor: string, everyMinutes: number): Schedule {
  if (Number.isNaN(Date.parse(anchor))) throw new Error(`Schedule anchor is not a date-time: ${anchor}`);
  if (!Number.isInteger(everyMinutes) || everyMinutes < 1 || everyMinutes > 10080) {
    throw new Error(`Schedule everyMinutes must be a whole number from 1 to 10080, got ${everyMinutes}`);
  }
  return { anchor, everyMinutes };
}

function readChoice<T extends string>(env: Record<string, string | undefined>, name: string, allowed: readonly T[]): T | undefined {
  const value = env[name];
  if (value === undefined || value === "") return undefined;
  if (!allowed.includes(value as T)) throw new Error(`${name} must be one of ${allowed.join(", ")}`);
  return value as T;
}

function readInteger(env: Record<string, string | undefined>, name: string, fallback: number): number {
  const value = env[name];
  if (value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) throw new Error(`${name} must be a whole number of at least 1`);
  return parsed;
}
