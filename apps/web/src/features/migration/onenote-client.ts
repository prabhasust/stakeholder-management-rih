// The OneNote import's client (F-033 contracts/migration-bff.openapi.yaml listOwnNotebooks and importOneNotePages; NFR-INT-06). It calls
// only the backend-for-frontend, as every feature client does, so a failure is the records client's `RecordsProblem`. Each import
// step is a new action and carries its own Idempotency-Key.
import { backendDoor, type BackendDoorOptions } from "../../shared/records/backend-door";
import type { WriteAction } from "../../shared/records/records-client";
import type { components } from "./migration-types";

type Schemas = components["schemas"];
export type NotebookChoice = Schemas["NotebookChoice"];
export type ImportStep = Schemas["OneNoteImportStep"];
export type ImportResult = Schemas["OneNoteImportResult"];

export interface OneNoteClient {
  listNotebooks: () => Promise<NotebookChoice[]>;
  importPages: (action: WriteAction, step: ImportStep) => Promise<ImportResult>;
}

export function createOneNoteClient(signIn: BackendDoorOptions): OneNoteClient {
  const send = backendDoor("/api/v1/onenote", signIn);
  return {
    listNotebooks: async () => ((await send("/notebooks", { method: "GET" })) as { notebooks: NotebookChoice[] }).notebooks,
    importPages: (action, step) => send("/imports", { method: "POST", headers: { "Idempotency-Key": action.idempotencyKey }, body: step }) as Promise<ImportResult>,
  };
}
