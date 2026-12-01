// Shared types for the profile check (F-011, data model section 3). One spelling of every reason code.

export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export type ReasonCode =
  | "profile-unreadable"
  | "field-unknown"
  | "field-missing"
  | "value-not-allowed"
  | "region-not-australian"
  | "region-missing"
  | "secret-value"
  | "simulation-in-client-profile"
  | "synthetic-statement-missing"
  | "client-statement-missing"
  | "production-in-ust-internal"
  | "resource-name-shared"
  | "budget-missing"
  | "alert-recipient-missing"
  | "posture-not-private"
  | "environment-type-missing"
  | "literal-in-reference-field"
  | "identifier-shaped-value"
  | "log-store-mismatch"
  | "served-environment-unknown"
  | "working-hours-not-allowed"
  | "environment-name-duplicate"
  | "served-environment-duplicate"
  | "hub-hours-not-covering";

export interface Reason {
  code: ReasonCode;
  /** JSON pointer to the field. */
  field: string;
  /** The second field, for the codes that name two. */
  otherField?: string;
  message: string;
  /** Only for region-not-australian; never a secret, a reference or an identifier. */
  value?: string;
  allowed?: string[];
}

export interface Placeholder {
  field: string;
  text: string;
}

export type ResultName = "accepted" | "not-ready-to-deploy" | "refused";

export interface CheckResult {
  result: ResultName;
  /** The file name only, never a folder path. */
  profile: string;
  reasons: Reason[];
  placeholders: Placeholder[];
}

/** The four Australian regions (FR-006, AZ-02). */
export const AUSTRALIAN_REGIONS = ["australiaeast", "australiasoutheast", "australiacentral", "australiacentral2"];

/** Appends one key or index to a JSON pointer, escaping `~` and `/` as RFC 6901 says. */
export function childPointer(parent: string, key: string | number): string {
  return `${parent}/${String(key).replace(/~/g, "~0").replace(/\//g, "~1")}`;
}

export function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
