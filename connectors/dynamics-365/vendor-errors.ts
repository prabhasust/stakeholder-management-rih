// What Dynamics 365's replies mean in the shared error categories (connector specification §7). A failure carries no body.
// The mapping is shared with CON-21 because both read the Dataverse Web API; this file is where CON-19 names it.
export {
  asConnectorFailure as asDynamicsFailure, connectorFailure as dynamicsFailure, failureForStatus, replyNotContract,
  type DataverseConnectorFailure as DynamicsFailure,
} from "../shared/dataverse-kit";
