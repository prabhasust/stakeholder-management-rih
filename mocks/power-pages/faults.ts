// The portal site mock's error replies and fault modes (spec §5): the same OData error format and the same five modes as
// the Dynamics 365 mock, because both copy the Dataverse Web API (SIM-MCK-05).
export {
  badRequest, DEFAULT_RETRY_AFTER_SECONDS, DEFAULT_SLOW_DELAY_MILLISECONDS, methodNotAllowed, noSuchResource, replyBeforeWork,
  unauthorised, unavailable, type DynamicsReply as PortalReply,
} from "../dynamics-365/faults";
