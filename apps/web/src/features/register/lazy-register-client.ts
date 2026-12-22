// The register client the app hands to the register session (F-014), with the real one loaded when the first register call is made.
// Why: the register pages are lazy chunks, but the app imported the real client itself, so it sat in the first load. This file stays
// tiny. F-030 needed the room to keep the first load under F-010's budget (180,000 bytes gzip).
import type { RegisterClient, RegisterClientOptions } from "./register-client";

export function createLazyRegisterClient(options: RegisterClientOptions): RegisterClient {
  let loaded: Promise<RegisterClient> | undefined;
  const real = (): Promise<RegisterClient> => {
    loaded ??= import("./register-client.js").then((module) => module.createRegisterClient(options));
    return loaded;
  };

  return {
    listStakeholders: async (...args) => (await real()).listStakeholders(...args),
    searchStakeholders: async (...args) => (await real()).searchStakeholders(...args),
    getPersonRecord: async (...args) => (await real()).getPersonRecord(...args),
    getOrganisationRecord: async (...args) => (await real()).getOrganisationRecord(...args),
    listLinkedRecords: async (...args) => (await real()).listLinkedRecords(...args),
    getPersonCard: async (...args) => (await real()).getPersonCard(...args),
    getOrganisationCard: async (...args) => (await real()).getOrganisationCard(...args),
    listOrganisationPeople: async (...args) => (await real()).listOrganisationPeople(...args),
    listReferenceValues: async (...args) => (await real()).listReferenceValues(...args),
    getOrganisationTree: async (...args) => (await real()).getOrganisationTree(...args),
    countsByOrganisationType: async () => (await real()).countsByOrganisationType(),
    checkDuplicates: async (...args) => (await real()).checkDuplicates(...args),
    // Made here, not by the real client, so it needs no load: a new user action is only a new Idempotency-Key.
    newWriteAction: () => ({ idempotencyKey: crypto.randomUUID() }),
    sendWrite: async (...args) => (await real()).sendWrite(...args),
  };
}
