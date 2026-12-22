// F-032 test support: checks a reply against a named schema of `notifications-bff.openapi.yaml`, with F-006's and F-013's references
// followed (the contract reuses their parameters and schemas). Returns the faults; an empty list means the reply matches.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { dereference, followRef, type Json } from "../helpers/openapi-refs";

export const NOTIFICATIONS_CONTRACT = "specs/032-notifications/contracts/notifications-bff.openapi.yaml";

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);

export function notificationSchemaErrors(schemaName: string, body: unknown): string[] {
  const node = followRef(NOTIFICATIONS_CONTRACT, `#/components/schemas/${schemaName}`).node;
  const validate = ajv.compile(dereference(NOTIFICATIONS_CONTRACT, node) as Json as object);
  return validate(body) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message}`);
}
