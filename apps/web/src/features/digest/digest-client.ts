// F-031 T082, T091 (FR-017, FR-021, NFR-INT-06; contracts/data-quality-bff.openapi.yaml): the weekly digest screens' client. It calls only the
// backend-for-frontend's digest doors, on the app's own origin, with the user's token. A save carries the user action's Idempotency-Key
// (reused by its retries) and no version: a choice is last write wins (DEC-F031-19). Types come from the generated contract file.
import { backendDoor, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { components } from "../data-quality/data-quality-types";

type Schemas = components["schemas"];
export type WeeklyDigest = Schemas["WeeklyDigest"];
export type DigestChangeItem = Schemas["DigestChangeItem"];
export type DigestReviewItem = Schemas["DigestReviewItem"];
export type DigestRoleGroup = Schemas["DigestRoleGroup"];
export type DigestRecordRef = Schemas["DigestRecordRef"];
export type DigestChoice = Schemas["DigestChoice"];
export type DigestChoiceView = Schemas["DigestChoiceView"];

export interface DigestClient {
  getDigest: () => Promise<WeeklyDigest>;
  getChoice: () => Promise<DigestChoiceView>;
  saveChoice: (choice: DigestChoice, idempotencyKey: string) => Promise<DigestChoiceView>;
}

export function createDigestClient(options: BackendDoorOptions): DigestClient {
  const send = backendDoor("/api/v1", options);
  return {
    getDigest: async () => (await send("/digest", { method: "GET" })) as WeeklyDigest,
    getChoice: async () => (await send("/me/digest-choice", { method: "GET" })) as DigestChoiceView,
    saveChoice: async (choice, idempotencyKey) =>
      (await send("/me/digest-choice", { method: "PUT", headers: { "Idempotency-Key": idempotencyKey }, body: choice })) as DigestChoiceView,
  };
}
