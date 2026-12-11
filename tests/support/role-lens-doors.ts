// F-015 T014: what the role lens system tests share. It checks replies against the lens contract, finds a seeded user from
// the key's profile name, and finds a role by its name. Expected values come from the answer key (FR-019), never from here.
// Test-only: nothing under services/, apps/, mocks/ or connectors/ loads this file.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { loadRoleLensInputs, type SeedRow } from "../../data/synthetic/role-lens-items";
import { resolveTestUser } from "../../data/synthetic/register-items";
import { dereference, followRef, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { hubUsers } from "./register-pack";

export type { DoorReply };

export const LENS_CONTRACT = "specs/015-role-lens/contracts/role-lens-bff.openapi.yaml";

const validators = new Map<string, (value: unknown) => string[]>();

/** The errors of a body against one named schema of the lens contract (cross-file references followed). */
export function lensContractErrors(schemaName: string, body: unknown): string[] {
  let validate = validators.get(schemaName);
  if (!validate) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const compiled = ajv.compile(dereference(LENS_CONTRACT, followRef(LENS_CONTRACT, `#/components/schemas/${schemaName}`).node) as Json);
    validate = (value: unknown) => (compiled(value) ? [] : (compiled.errors ?? []).map((error) => `${error.instancePath} ${error.message}`));
    validators.set(schemaName, validate);
  }
  return validate(body);
}

/** The seeded hub user the key means by a profile name such as "network-cleared". */
export function userOfProfile(profile: string): string {
  const inputs = loadRoleLensInputs(hubUsers(), [] as SeedRow[]);
  return resolveTestUser(profile, inputs.users, { testUserProfiles: inputs.profiles }).hubUserId;
}

export interface LinkedRecordReply { id: string; table: string; title: string | null }
export interface LinkedRecordsReply {
  linked: { commitments: LinkedRecordReply[]; issues: LinkedRecordReply[]; risks: LinkedRecordReply[]; documents: LinkedRecordReply[]; more?: boolean };
  rollUpComplete: boolean;
}

/** `listLinkedRecords` as a seeded user for a person ("people") or an organisation ("organisations"), with the lens in the query. */
export async function listLinkedRecords(
  system: StartedSystem, hubUserId: string, kind: "people" | "organisations", id: string, lens: { internalRole?: string; externalRole?: string },
): Promise<DoorReply> {
  const text = new URLSearchParams(Object.entries(lens).filter((pair): pair is [string, string] => pair[1] !== undefined)).toString();
  return callBackend(system, await system.tokenFor(hubUserId), "GET", `/api/v1/register/${kind}/${id}/linked-records${text === "" ? "" : `?${text}`}`, {});
}

/** Every record id a linked-records reply lists, over the four lists. */
export const linkedIdsOf = (view: LinkedRecordsReply): string[] =>
  [...view.linked.commitments, ...view.linked.issues, ...view.linked.risks, ...view.linked.documents].map((record) => record.id);

/** `getRoleLensChoices` as a seeded user, with the chosen roles in the query. */
export async function getChoices(system: StartedSystem, hubUserId: string, chosen: { internalRole?: string; externalRole?: string } = {}): Promise<DoorReply> {
  const query = new URLSearchParams(Object.entries(chosen).filter((pair): pair is [string, string] => pair[1] !== undefined));
  const text = query.toString();
  return callBackend(system, await system.tokenFor(hubUserId), "GET", `/api/v1/role-lens/choices${text === "" ? "" : `?${text}`}`, {});
}
