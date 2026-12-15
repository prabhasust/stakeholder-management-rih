// The portal mock's routes and rules PP-01 to PP-09 (portal-mock.md). One request goes:
//   find the route -> PP-01 / PP-02 / PP-07 who may use it -> the run's fault (lodging and receipt read only) ->
//   PP-09 shape of the request -> the rule of the route -> the content faults `bad_data` and `duplicate`.
import type { ContractChecks } from "../shared/contract-checks";
import { findSeededUser, PORTAL_SERVICE_PERSONA_ID } from "../shared/persona";
import type { SourceCaller } from "../shared/public-source-listener";
import { replyForCommonFault, type FaultSettings } from "../shared/public-source-faults";
import { isUuidV4, problemReply, TEST_PERSONA_ID, type SourceLogEntry, type SourceReply, type SourceRequest } from "../shared/public-source-http";
import { MOCK_VERSION, describeConsultationPortalMock } from "./description";
import { deliveriesOf, withBadData } from "./faults";
import { isSubmissionStatus, receiptOf, type PortalState, type SubmissionStatus } from "./state";

/** PP-08: every lodged text carries this marking (SIM-DAT-09). */
export const MARKING = "SIMULATED DATA – NOT A REAL COMMUNICATION";
const RECEIPT_ID = /^RCPT-[A-Z0-9]{8}$/;

type Operation = "lodgeSubmission" | "getSubmissionReceipt" | "setSubmissionStatus" | "getPortalMockStatus";

interface FoundRoute {
  operation: Operation;
  /** The path as the contract writes it, for the body check. */
  contractPath: string;
  receiptId?: string;
}

/** Which operation a request is, from its method and path. Nothing else is served. */
function findRoute(method: string, path: string): FoundRoute | undefined {
  if (method === "POST" && path === "/gov/submissions") return { operation: "lodgeSubmission", contractPath: "/gov/submissions" };
  if (method === "GET" && path === "/status") return { operation: "getPortalMockStatus", contractPath: "/status" };
  const receipt = /^\/gov\/submissions\/([^/]+)(\/status)?$/.exec(path);
  if (!receipt) return undefined;
  if (method === "GET" && !receipt[2]) return { operation: "getSubmissionReceipt", contractPath: "/gov/submissions/{receiptId}", receiptId: receipt[1] };
  if (method === "PUT" && receipt[2]) return { operation: "setSubmissionStatus", contractPath: "/gov/submissions/{receiptId}/status", receiptId: receipt[1] };
  return undefined;
}

export interface PortalRoutesDependencies {
  checks: ContractChecks;
  faults: FaultSettings;
  stateOf(runId: string): PortalState | undefined;
  unattributedRequests(): SourceLogEntry[];
}

export function createPortalAnswer(dependencies: PortalRoutesDependencies) {
  const { checks, faults, stateOf } = dependencies;

  /** PP-09 (and PP-08): why the request is malformed, or nothing. Names only; no value is repeated. */
  function whyMalformed(route: FoundRoute, request: SourceRequest): string | undefined {
    if (!request.requestIdentifierSent) return "x-request-id is missing or is not a UUID v4";
    if ([...request.query.keys()].length > 0) return "no query parameter is declared";
    if (route.receiptId !== undefined && !RECEIPT_ID.test(route.receiptId)) return "the receipt identifier is not of the form RCPT-";
    if (request.bodyProblem === "not_json") return "the body is not a JSON object";

    if (route.operation === "lodgeSubmission") {
      if (!isUuidV4(request.headers["idempotency-key"])) return "Idempotency-Key is missing or is not a UUID v4";
      const bodyRefusal = checks.refusalOfBody(route.contractPath, "post", request.body);
      if (bodyRefusal) return bodyRefusal;
      return (request.body.text as string).includes(MARKING) ? undefined : "the text lacks the simulated-data marking";
    }
    if (route.operation === "setSubmissionStatus") {
      if (Object.keys(request.body).join() !== "status") return "the body must hold the field status and no other";
      return isSubmissionStatus(request.body.status) ? undefined : "the status is not one of the three";
    }
    return Object.keys(request.body).length > 0 ? "this operation takes no body" : undefined;
  }

  return async function answer(request: SourceRequest, caller: SourceCaller): Promise<SourceReply> {
    const id = request.requestIdentifier;
    const route = findRoute(request.method, request.path);
    if (!route) return problemReply(404, "not_found", "There is no such operation", id);

    if (route.operation === "lodgeSubmission") {
      // PP-02: only a seeded hub user lodges. Anything else, the hub's own identity included, is refused (and logged).
      if (!findSeededUser(caller.personaId)) {
        return problemReply(403, "hub_identity_lodging_refused", "Only a person lodges a submission; the hub never does", id);
      }
    } else {
      // PP-01 and PP-07: the receipt read is for the reading identity, the controls for the test persona.
      const allowedPersona = route.operation === "getSubmissionReceipt" ? PORTAL_SERVICE_PERSONA_ID : TEST_PERSONA_ID;
      if (caller.personaId !== allowedPersona) return problemReply(403, "forbidden", "This identity may not use this operation", id);
    }

    const state = stateOf(caller.run.runId);
    if (!state) return problemReply(500, "mock_error", "The run has no state", id);
    const mode = caller.run.faultMode;

    const isControl = route.operation === "setSubmissionStatus" || route.operation === "getPortalMockStatus";
    if (!isControl) {
      const faultReply = await replyForCommonFault(mode, faults, id);
      if (faultReply) return faultReply;
    }
    if (request.bodyProblem === "too_large") return problemReply(413, "body_too_large", "The body is over 64 KiB", id);
    const malformed = whyMalformed(route, request);
    if (malformed) return problemReply(400, "bad_request", malformed, id);

    if (route.operation === "getPortalMockStatus") {
      const description = describeConsultationPortalMock();
      return {
        status: 200,
        body: {
          marker: "SIMULATED DATA", mockVersion: MOCK_VERSION, copiesInterface: description.copies, seedName: "sys-023",
          packVersion: state.packVersion, faultMode: mode, counts: { submissions: state.submissionCount() },
          requests: state.log.list(), unattributedRequests: dependencies.unattributedRequests(),
        },
      };
    }

    if (route.operation === "setSubmissionStatus") {
      const moved = state.moveStatus(route.receiptId as string, request.body.status as SubmissionStatus);
      if (moved === "unknown") return problemReply(404, "not_found", "There is no such receipt", id);
      if (moved === "not_forward") return problemReply(409, "status_not_forward", "A status moves forward only", id);
      return { status: 204 };
    }

    if (route.operation === "getSubmissionReceipt") {
      const submission = state.receiptFor(route.receiptId as string, caller.personaId);
      if (!submission) return problemReply(404, "not_found", "There is no such receipt", id);
      return withBadData({ status: 200, body: receiptOf(submission) }, mode, state.malformedPayload);
    }

    // lodgeSubmission. In `duplicate` mode the same lodging is delivered twice and PP-06 keeps one receipt.
    const lodging = {
      ...lodgingOf(request), runId: caller.run.runId, lodgerId: caller.personaId, now: caller.run.clock.now() ?? caller.run.time.now(),
    };
    let outcome = state.lodge(lodging);
    for (let delivery = 1; delivery < deliveriesOf(mode); delivery += 1) outcome = state.lodge(lodging);
    if (outcome.outcome === "unknown_consultation") return problemReply(404, "not_found", "There is no such consultation", id);
    return withBadData({ status: 201, body: receiptOf(outcome.submission) }, mode, state.malformedPayload);
  };
}

/** The fields of a lodging that whyMalformed has already checked. */
function lodgingOf(request: SourceRequest): { consultationItemId: string; text: string; idempotencyKey: string } {
  return {
    consultationItemId: request.body.consultationItemId as string,
    text: request.body.text as string,
    idempotencyKey: request.headers["idempotency-key"] as string,
  };
}
