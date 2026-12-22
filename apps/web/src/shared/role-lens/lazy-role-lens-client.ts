// The role lens client the app hands to the role lens session (F-015), with the real one loaded when the first call is made.
// Why: the lens is drawn on pages that are lazy chunks, but the app imported the real client itself, so it sat in the first load.
// This file stays tiny. F-030 needed the room to keep the first load under F-010's budget (180,000 bytes gzip).
import type { BackendDoorOptions } from "../records/backend-door";
import type { RoleLensClient } from "./role-lens-client";

export function createLazyRoleLensClient(options: BackendDoorOptions): RoleLensClient {
  let loaded: Promise<RoleLensClient> | undefined;
  return {
    getChoices: async (chosen) => {
      loaded ??= import("./role-lens-client.js").then((module) => module.createRoleLensClient(options));
      return (await loaded).getChoices(chosen);
    },
  };
}
