// Which user tokens the Dynamics 365 mock accepts (DYN-01, FR-001, SIM-M365-04).
// In sandbox the BFF gets the user's Dynamics token by an on-behalf-of exchange (F-004 open item OI-F017-03). In
// simulated mode there is no exchange: the identity mock signs a user token whose audience is the Dynamics 365
// environment, and this mock trusts exactly the identity mock's keys and issuer (mocks/shared/identity-trust.ts).

/**
 * ASSUMPTION: the audience of a user token for the simulated Dynamics 365 environment. It is the environment address
 * of the contract's sandbox server entry; the real value is a [Confirm] item of the first sandbox run (DEC-F039-12).
 */
export const DYNAMICS_AUDIENCE = "https://srih-evo-sim.crm6.dynamics.com";

export type { IdentityTrust as DynamicsIdentity } from "../shared/identity-trust";
