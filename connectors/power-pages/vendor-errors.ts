// What a reply from the portal site means in the shared error categories. The rules are the ones CON-19 uses
// (connector specification §7); CON-21 adds that a 401 is its own token being refused, which is final.
export { asConnectorFailure as asPortalFailure, connectorFailure as portalFailure, failureForStatus, replyNotContract } from "../shared/dataverse-kit";
