// The interaction client the app hands to the interaction session (F-015, F-016), with the real one loaded when the first call is made.
// Why: the interaction pages are lazy chunks, but the app imported the real client itself, so it sat in the first load. This file stays
// tiny. F-030 needed the room to keep the first load under F-010's budget (180,000 bytes gzip).
import type { InteractionClient, InteractionClientOptions } from "./interaction-client";

export function createLazyInteractionClient(options: InteractionClientOptions): InteractionClient {
  let loaded: Promise<InteractionClient> | undefined;
  const real = (): Promise<InteractionClient> => {
    loaded ??= import("./interaction-client.js").then((module) => module.createInteractionClient(options));
    return loaded;
  };

  return {
    getTimeline: async (...args) => (await real()).getTimeline(...args),
    getFilterChoices: async (...args) => (await real()).getFilterChoices!(...args),
    listRoleSuggestions: async (...args) => (await real()).listRoleSuggestions(...args),
    getInteraction: async (...args) => (await real()).getInteraction(...args),
    // Made here, not by the real client, so it needs no load: a new user action is only a new Idempotency-Key.
    newWriteAction: () => ({ idempotencyKey: crypto.randomUUID() }),
    sendWrite: async (...args) => (await real()).sendWrite(...args),
    confirmInteraction: async (...args) => (await real()).confirmInteraction(...args),
    getInteractionSource: async (...args) => (await real()).getInteractionSource(...args),
    listInteractionDocuments: async (...args) => (await real()).listInteractionDocuments(...args),
    listInteractionTypes: async () => (await real()).listInteractionTypes(),
    listSourceDocuments: async () => (await real()).listSourceDocuments(),
    removeInteraction: async (...args) => (await real()).removeInteraction(...args),
    restoreInteraction: async (...args) => (await real()).restoreInteraction(...args),
    listRemovedInteractions: async (...args) => (await real()).listRemovedInteractions(...args),
  };
}
