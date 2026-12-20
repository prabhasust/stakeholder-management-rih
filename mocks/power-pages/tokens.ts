// Which token the portal site mock accepts (PRT-01, ADR-F039-02, SIM-CON-06): the application token of CON-21's own
// client, issued by the identity mock for the portal audience. Never a user token, never another connector's token.

/** CON-21's client in the identity mock (F-004 contract 1.2.0). */
export const PORTAL_READER_CLIENT_ID = "srih-sim-portal-reader";

/** ASSUMPTION: the audience the identity mock gives the portal reader's token; the real one is a sandbox [Confirm]. */
export const PORTAL_AUDIENCE = "https://portal.srih-sim.example";

export type { IdentityTrust as PortalIdentity } from "../shared/identity-trust";
