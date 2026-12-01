// Cross-field rules of the profile check: one function per rule, each returning the reasons it finds (data model section 3).
// A rule never quotes a value, except a region name that is plainly letters and digits (FR-006).
import { AUSTRALIAN_REGIONS, JsonObject, JsonValue, Reason, childPointer, isObject } from "./types";
import { NAMED_REFERENCE, isIdentifierShaped, isSecretShaped } from "./value-shapes";

export type Rule = (profile: JsonObject) => Reason[];

const REGION_FIELD = /^\/(?:environments\/\d+|mockHub)\/(?:primaryRegion|recoveryRegion|resourceRegions\/[^/]+)$/;
const ENVIRONMENT_TYPES = ["Development", "Test", "UAT", "Production"];
const PLAIN_REGION_TEXT = /^[A-Za-z0-9 ]{1,40}$/;

/** True for every field that holds a region. The schema step stays silent on these; the region rule alone speaks (FR-006). */
export function isRegionField(pointer: string): boolean {
  return REGION_FIELD.test(pointer);
}

/** An environment or the mock hub, with where it sits in the profile. */
interface Unit {
  pointer: string;
  item: JsonObject;
}

function environmentsOf(profile: JsonObject): Unit[] {
  if (!Array.isArray(profile.environments)) return [];
  return profile.environments.flatMap((item, index) => (isObject(item) ? [{ pointer: `/environments/${index}`, item }] : []));
}

function mockHubOf(profile: JsonObject): Unit | undefined {
  return isObject(profile.mockHub) ? { pointer: "/mockHub", item: profile.mockHub } : undefined;
}

function unitsOf(profile: JsonObject): Unit[] {
  const hub = mockHubOf(profile);
  return hub ? [...environmentsOf(profile), hub] : environmentsOf(profile);
}

function stringList(value: JsonValue | undefined): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}

// ---- FR-006: regions --------------------------------------------------------------------------------------------

function regionNotAustralian(field: string, value: JsonValue): Reason {
  const printable = typeof value === "string" && PLAIN_REGION_TEXT.test(value) && !isSecretShaped(value) && !isIdentifierShaped(value);
  return {
    code: "region-not-australian",
    field,
    message: "The region is not one of the four Australian regions.",
    ...(printable ? { value } : {}),
    allowed: AUSTRALIAN_REGIONS,
  };
}

/** Every region field is one of the four Australian codes, exactly as written. The schema step leaves these fields to this rule. */
export function regionRule(profile: JsonObject): Reason[] {
  const reasons: Reason[] = [];
  const check = (field: string, value: JsonValue) => {
    if (typeof value !== "string" || !AUSTRALIAN_REGIONS.includes(value)) reasons.push(regionNotAustralian(field, value));
  };
  for (const { pointer, item } of unitsOf(profile)) {
    for (const key of ["primaryRegion", "recoveryRegion"]) {
      const field = childPointer(pointer, key);
      if (item[key] === undefined) reasons.push({ code: "region-missing", field, message: "The region is missing." });
      else check(field, item[key]);
    }
    if (isObject(item.resourceRegions)) {
      for (const [key, value] of Object.entries(item.resourceRegions)) check(childPointer(childPointer(pointer, "resourceRegions"), key), value);
    }
  }
  return reasons;
}

// ---- FR-008, FR-027: the kind of profile ----------------------------------------------------------------------------

/** A client profile has no mock hub, and each kind carries its own data statement. */
export function kindStatementRule(profile: JsonObject): Reason[] {
  const reasons: Reason[] = [];
  if (profile.kind === "client" && profile.mockHub !== undefined) {
    reasons.push({ code: "simulation-in-client-profile", field: "/mockHub", message: "A client profile must not hold a mock hub (simulation stays in UST's own environments)." });
  }
  if (profile.kind === "ust-internal" && profile.dataStatement !== "synthetic-only") {
    reasons.push({ code: "synthetic-statement-missing", field: "/dataStatement", message: "A UST internal profile must state synthetic-only." });
  }
  if (profile.kind === "client" && profile.dataStatement !== "client-tenant-subscriptions") {
    reasons.push({ code: "client-statement-missing", field: "/dataStatement", message: "A client profile must state client-tenant-subscriptions." });
  }
  return reasons;
}

/** A UST internal profile holds no Production environment. The refusal follows the type, never the name (D-07). */
export function productionRule(profile: JsonObject): Reason[] {
  if (profile.kind !== "ust-internal") return [];
  return environmentsOf(profile)
    .filter(({ item }) => item.type === "Production")
    .map(({ pointer }) => ({ code: "production-in-ust-internal" as const, field: childPointer(pointer, "type"), message: "A UST internal profile must not hold an environment of type Production." }));
}

/** A client profile has an environment of each of the four types. */
export function environmentTypeRule(profile: JsonObject): Reason[] {
  if (profile.kind !== "client") return [];
  const present = environmentsOf(profile).map(({ item }) => item.type);
  return ENVIRONMENT_TYPES.filter((type) => !present.includes(type)).map((type) => ({
    code: "environment-type-missing" as const,
    field: "/environments",
    message: `A client profile needs an environment of type ${type}.`,
  }));
}

// ---- FR-025: named references -------------------------------------------------------------------------------------

function referenceFields(profile: JsonObject): Array<{ field: string; value: JsonValue | undefined }> {
  const fields = [{ field: "/tenant", value: profile.tenant }];
  for (const { pointer, item } of unitsOf(profile)) {
    const groups: JsonObject = isObject(item.accessGroups) ? item.accessGroups : {};
    const budget: JsonObject = isObject(item.budget) ? item.budget : {};
    const entryPoint: JsonObject = isObject(item.entryPoint) ? item.entryPoint : {};
    fields.push({ field: childPointer(pointer, "subscription"), value: item.subscription });
    fields.push({ field: childPointer(pointer, "deployingIdentity"), value: item.deployingIdentity });
    fields.push({ field: `${pointer}/entryPoint/hostName`, value: entryPoint.hostName });
    if (profile.kind === "client") fields.push({ field: childPointer(pointer, "securityEventDestination"), value: item.securityEventDestination });
    const lists: Array<[string, JsonValue | undefined]> = [
      [`${pointer}/accessGroups/readers`, groups.readers],
      [`${pointer}/accessGroups/securityReaders`, groups.securityReaders],
      [`${pointer}/accessGroups/elevation`, groups.elevation],
      [`${pointer}/budget/alertRecipients`, budget.alertRecipients],
    ];
    for (const [listPointer, list] of lists) {
      if (Array.isArray(list)) list.forEach((value, index) => fields.push({ field: childPointer(listPointer, index), value }));
    }
  }
  return fields;
}

/** A field that must be a named reference refuses anything else, and the message never quotes it. */
export function referenceRule(profile: JsonObject): Reason[] {
  return referenceFields(profile)
    .filter(({ value }) => value !== undefined && !(typeof value === "string" && NAMED_REFERENCE.test(value)))
    .map(({ field }) => ({ code: "literal-in-reference-field" as const, field, message: "This field must be a named reference (ref:name); the real value is supplied at deploy time." }));
}

// ---- FR-009: names are used once ------------------------------------------------------------------------------------

/** No resource name appears twice in the whole profile, primary names and recovery names together (D-20). */
export function resourceNameRule(profile: JsonObject): Reason[] {
  const reasons: Reason[] = [];
  const firstSeen = new Map<string, string>();
  for (const { pointer, item } of unitsOf(profile)) {
    for (const group of ["resourceNames", "recoveryResourceNames"]) {
      if (!isObject(item[group])) continue;
      for (const [key, value] of Object.entries(item[group])) {
        if (typeof value !== "string") continue;
        const field = `${pointer}/${group}/${key}`;
        const first = firstSeen.get(value);
        if (first === undefined) firstSeen.set(value, field);
        else reasons.push({ code: "resource-name-shared", field: first, otherField: field, message: "Two resources use the same name; every name must be used once." });
      }
    }
  }
  return reasons;
}

/** Environment names are unique, the hub's name included; the hub serves each environment once (D-18). */
export function nameDuplicateRule(profile: JsonObject): Reason[] {
  const reasons: Reason[] = [];
  const firstSeen = new Map<string, string>();
  for (const { pointer, item } of unitsOf(profile)) {
    if (typeof item.name !== "string") continue;
    const first = firstSeen.get(item.name);
    if (first === undefined) firstSeen.set(item.name, childPointer(pointer, "name"));
    else reasons.push({ code: "environment-name-duplicate", field: first, otherField: childPointer(pointer, "name"), message: "Two environments, or an environment and the mock hub, have the same name." });
  }
  const served = mockHubOf(profile)?.item.servedEnvironments;
  const firstServed = new Map<string, number>();
  (Array.isArray(served) ? served : []).forEach((name, index) => {
    if (typeof name !== "string") return;
    const first = firstServed.get(name);
    if (first === undefined) firstServed.set(name, index);
    else reasons.push({ code: "served-environment-duplicate", field: `/mockHub/servedEnvironments/${first}`, otherField: `/mockHub/servedEnvironments/${index}`, message: "The mock hub lists the same environment more than once." });
  });
  return reasons;
}

// ---- FR-010, FR-013, FR-015: budget, posture, working hours ----------------------------------------------------------------

/** Every environment and the hub has a monthly amount and at least one alert recipient. */
export function budgetRule(profile: JsonObject): Reason[] {
  const reasons: Reason[] = [];
  for (const { pointer, item } of unitsOf(profile)) {
    if (!isObject(item.budget)) continue;
    if (item.budget.monthlyAmount === undefined) {
      reasons.push({ code: "budget-missing", field: `${pointer}/budget/monthlyAmount`, message: "The budget has no monthly amount." });
    }
    const recipients = item.budget.alertRecipients;
    if (recipients === undefined || (Array.isArray(recipients) && recipients.length === 0)) {
      reasons.push({ code: "alert-recipient-missing", field: `${pointer}/budget/alertRecipients`, message: "The budget has no alert recipient." });
    }
  }
  return reasons;
}

/** A client environment is always private (D-05). */
export function postureRule(profile: JsonObject): Reason[] {
  if (profile.kind !== "client") return [];
  return environmentsOf(profile)
    .filter(({ item }) => item.networkPosture === "service-restricted")
    .map(({ pointer }) => ({ code: "posture-not-private" as const, field: childPointer(pointer, "networkPosture"), message: "A client environment must have network posture private." }));
}

/** Working hours are required for every environment that is not Production and for the hub, and refused on Production. */
export function workingHoursRule(profile: JsonObject): Reason[] {
  const reasons: Reason[] = [];
  for (const { pointer, item } of environmentsOf(profile)) {
    const field = childPointer(pointer, "workingHours");
    if (item.type === "Production" && item.workingHours !== undefined) {
      reasons.push({ code: "working-hours-not-allowed", field, message: "A Production environment never scales down, so it has no working hours." });
    } else if (ENVIRONMENT_TYPES.includes(item.type as string) && item.type !== "Production" && item.workingHours === undefined) {
      reasons.push({ code: "working-hours-not-allowed", field, message: "An environment that is not Production needs working hours." });
    }
  }
  const hub = mockHubOf(profile);
  if (hub && hub.item.workingHours === undefined) {
    reasons.push({ code: "working-hours-not-allowed", field: "/mockHub/workingHours", message: "The mock hub needs working hours." });
  }
  return reasons;
}

// ---- FR-016, FR-021, FR-015: the mock hub and the log stores -------------------------------------------------------------

/** The mock hub serves only environments that are in the profile. */
export function servedEnvironmentRule(profile: JsonObject): Reason[] {
  const known = environmentsOf(profile).map(({ item }) => item.name);
  const served = mockHubOf(profile)?.item.servedEnvironments;
  return (Array.isArray(served) ? served : []).flatMap((name, index) =>
    typeof name === "string" && !known.includes(name)
      ? [{ code: "served-environment-unknown" as const, field: `/mockHub/servedEnvironments/${index}`, message: "The mock hub serves an environment that is not in this profile." }]
      : [],
  );
}

/** In a UST internal profile, security events go to the unit's own log store and no other (D-08). */
export function logStoreRule(profile: JsonObject): Reason[] {
  if (profile.kind !== "ust-internal") return [];
  return unitsOf(profile).flatMap(({ pointer, item }) => {
    const own = isObject(item.resourceNames) ? item.resourceNames.logStore : undefined;
    const destination = item.securityEventDestination;
    return typeof own === "string" && typeof destination === "string" && own !== destination
      ? [{ code: "log-store-mismatch" as const, field: childPointer(pointer, "securityEventDestination"), message: "The security-event destination must be this unit's own log store." }]
      : [];
  });
}

interface Hours {
  days: string[];
  start: string;
  end: string;
  timeZone: string;
}

function hoursOf(value: JsonValue | undefined): Hours | undefined {
  if (!isObject(value) || typeof value.start !== "string" || typeof value.end !== "string" || typeof value.timeZone !== "string") return undefined;
  return { days: stringList(value.days), start: value.start, end: value.end, timeZone: value.timeZone };
}

/** The hub's hours cover an environment's when the time zone matches, every day is there, and it starts no later and ends no earlier (D-17). */
function covers(hub: Hours, environment: Hours): boolean {
  return hub.timeZone === environment.timeZone && environment.days.every((day) => hub.days.includes(day)) && hub.start <= environment.start && hub.end >= environment.end;
}

export function hubHoursRule(profile: JsonObject): Reason[] {
  const hub = mockHubOf(profile);
  const hubHours = hoursOf(hub?.item.workingHours);
  if (!hub || !hubHours) return [];
  const served = stringList(hub.item.servedEnvironments);
  return environmentsOf(profile).flatMap(({ pointer, item }) => {
    const hours = hoursOf(item.workingHours);
    return hours && served.includes(item.name as string) && !covers(hubHours, hours)
      ? [{ code: "hub-hours-not-covering" as const, field: "/mockHub/workingHours", otherField: childPointer(pointer, "workingHours"), message: "The mock hub's working hours do not cover those of an environment it serves." }]
      : [];
  });
}

/** The rules, run in this order. Every reason is collected; none stops the others. */
export const RULES: Rule[] = [
  regionRule,
  kindStatementRule,
  productionRule,
  environmentTypeRule,
  referenceRule,
  resourceNameRule,
  nameDuplicateRule,
  budgetRule,
  postureRule,
  workingHoursRule,
  servedEnvironmentRule,
  logStoreRule,
  hubHoursRule,
];
