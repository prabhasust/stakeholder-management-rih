// What the portal site mock applies (PRT-01 to PRT-05; mock-specifications/portal-site-mock.md §4). The mock's own copy of
// the access rule: early warning for CON-21, never proof of how a real environment decides (T-SBX-02).
import { PORTAL_AUDIENCE, PORTAL_READER_CLIENT_ID } from "./tokens";

/** The mock's own copy of the sensitivity levels: a mock never imports the access model (R-16). */
const SENSITIVITY_LEVELS = ["general", "sensitive", "restricted"] as const;

/** The columns CON-21 selects, and the one order it asks for (PRT-03). The contract holds the same strings. */
export const SUBMISSION_SELECT = "srih_consultationsubmissionid,srih_consultationreference,srih_submittername,srih_submissiontext,createdon";
export const SUBMISSION_ORDER = "createdon asc,srih_consultationsubmissionid asc";
export const SUBMISSION_ENTITY_SET = "srih_consultationsubmissions";

export const DEFAULT_PAGE_SIZE = 50;
export const MAXIMUM_PAGE_SIZE = 100;

/** The seed's name for CON-21's own identity: the one viewer of every submission (spec §4). */
export const SERVICE_VIEWER = "SERVICE-CON-21";

/** PRT-01: the application token of CON-21's client for the portal audience, with no user in it. */
export function isPortalReaderToken(claims: Record<string, unknown>): boolean {
  return claims.idtyp === "app" && claims.appid === PORTAL_READER_CLIENT_ID && claims.aud === PORTAL_AUDIENCE;
}

/** PRT-03: the time of `createdon ge <time>`, or nothing when the text is any other filter. */
export function createdOnFilter(text: string): number | undefined {
  const match = /^createdon ge ([0-9TZ:.+-]{10,35})$/.exec(text);
  const time = match ? Date.parse(match[1]) : Number.NaN;
  return Number.isNaN(time) ? undefined : time;
}

export interface JudgedSubmission {
  sensitivity?: unknown;
  /** Who may read it: the CON-21 service identity. `permittedViewers` holds the two mock personas and is not read here. */
  seedViewers: readonly string[];
  responsiblePersonId: string;
}

/**
 * The people who may read a submission. Where the sensitivity cannot be read it is treated as the most restrictive
 * level, so only its responsible person sees it (principle P7, fail closed); the service client then reads it only
 * when the seed names the service as responsible.
 */
export function viewersOf(submission: JudgedSubmission): readonly string[] {
  const readable = (SENSITIVITY_LEVELS as readonly unknown[]).includes(submission.sensitivity);
  return readable ? submission.seedViewers : [submission.responsiblePersonId];
}
