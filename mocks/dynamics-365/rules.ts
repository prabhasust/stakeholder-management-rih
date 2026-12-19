// What the Dynamics 365 mock applies (DYN-01 to DYN-06; mock-specifications/dynamics-365-mock.md §4). The mock's own copy
// of the access rule: early warning for the connector, never proof of how a real environment decides (T-SBX-01).

/** The mock's own copy of the sensitivity levels: a mock never imports the access model (R-16). */
const SENSITIVITY_LEVELS = ["general", "sensitive", "restricted"] as const;

/** The only columns the connector may select (DYN-03). The contract holds the same two strings. */
export const ACCOUNT_SELECT = "accountid,name,websiteurl,address1_city";
export const CONTACT_SELECT = "contactid,fullname,jobtitle,emailaddress1,telephone1,_parentcustomerid_value";

/** DYN-04: the page size when the caller sends none, and the most the mock gives in a page. */
export const DEFAULT_PAGE_SIZE = 50;
export const MAXIMUM_PAGE_SIZE = 100;

/** A user token for the Dynamics environment: not an application token (DYN-01). */
export function isUserToken(claims: Record<string, unknown>): boolean {
  return claims.idtyp !== "app" && claims.appid === undefined && typeof claims.oid === "string" && claims.oid !== "";
}

/** What the mock needs of a seeded item to decide who sees it. */
export interface JudgedRecord {
  sensitivity?: unknown;
  /** The seeded users cleared for the record. `permittedViewers` holds the two mock personas and is not read here. */
  seedViewers: readonly string[];
  responsiblePersonId: string;
}

/**
 * DYN-02: the people who may read a record. Where the sensitivity cannot be read the record is treated as the most
 * restrictive level, so only its responsible person sees it (principle P7, fail closed).
 */
export function viewersOf(record: JudgedRecord): readonly string[] {
  const readable = (SENSITIVITY_LEVELS as readonly unknown[]).includes(record.sensitivity);
  return readable ? record.seedViewers : [record.responsiblePersonId];
}
