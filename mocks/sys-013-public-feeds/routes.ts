// The feeds mock's routes and rules PF-01 to PF-10 (feeds-mock.md). One request goes:
//   find the route -> PF-01 / PF-08 who may use it -> the run's fault (reads only) -> PF-10 shape of the request ->
//   the rule of the route -> the content faults `bad_data` and `duplicate` (reads only).
import type { ContractChecks } from "../shared/contract-checks";
import { FEEDS_SERVICE_PERSONA_ID } from "../shared/persona";
import type { SourceCaller } from "../shared/public-source-listener";
import { replyForCommonFault, type FaultSettings } from "../shared/public-source-faults";
import { problemReply, TEST_PERSONA_ID, type SourceLogEntry, type SourceReply, type SourceRequest } from "../shared/public-source-http";
import { MOCK_VERSION, describePublicFeedsMock } from "./description";
import { withBadElement, withItemTwice } from "./faults";
import { isFeedMode, type Consultation, type DirectoryChange, type FeedMode, type FeedsState, type PolicyItem } from "./state";

const DEFAULT_LIMIT = 200;

interface Route {
  method: string;
  path: string;
  /** A read is for the reading identity and can be faulted; a control is for the test persona and never is. */
  kind: "read" | "control";
  /** Every query parameter the contract declares for the route; any other is refused (PF-10). */
  parameters: string[];
  required: string[];
}

const ROUTES: Route[] = [
  { method: "GET", path: "/directory/people", kind: "read", parameters: ["org", "changedSince", "limit"], required: ["org", "changedSince"] },
  { method: "GET", path: "/policy/items", kind: "read", parameters: ["since", "limit"], required: ["since"] },
  { method: "GET", path: "/policy/consultations", kind: "read", parameters: ["status"], required: ["status"] },
  { method: "PUT", path: "/directory/feed-mode", kind: "control", parameters: [], required: [] },
  { method: "GET", path: "/status", kind: "control", parameters: [], required: [] },
];

export interface FeedsRoutesDependencies {
  checks: ContractChecks;
  faults: FaultSettings;
  stateOf(runId: string): FeedsState | undefined;
  unattributedRequests(): SourceLogEntry[];
}

const byTimeThenItem = <Item extends { itemId: string }>(timeOf: (item: Item) => string) => (first: Item, second: Item): number =>
  Date.parse(timeOf(first)) - Date.parse(timeOf(second)) || first.itemId.localeCompare(second.itemId);

export function createFeedsAnswer(dependencies: FeedsRoutesDependencies) {
  const { checks, faults, stateOf } = dependencies;

  /** PF-10: why the request is malformed, or nothing. Names only; no value of the request is repeated. */
  function whyMalformed(route: Route, request: SourceRequest): string | undefined {
    if (!request.requestIdentifierSent) return "x-request-id is missing or is not a UUID v4";
    for (const name of new Set(request.query.keys())) {
      if (!route.parameters.includes(name)) return `the query parameter ${name} is not declared`;
    }
    for (const name of route.required) {
      if (!request.query.has(name)) return `the query parameter ${name} is required`;
    }
    for (const name of route.parameters) {
      const value = request.query.get(name);
      const refusal = value === null ? undefined : checks.refusalOfParameter(route.path, route.method.toLowerCase(), name, value);
      if (refusal) return refusal;
    }
    if (request.bodyProblem === "not_json") return "the body is not a JSON object";
    if (route.method === "PUT") {
      // The contract's body is exactly `{ mode }` with one of three values.
      if (Object.keys(request.body).join() !== "mode") return "the body must hold the field mode and no other";
      return isFeedMode(request.body.mode) ? undefined : "the mode is not one of the three";
    }
    return Object.keys(request.body).length > 0 ? "this operation takes no body" : undefined;
  }

  const limitOf = (request: SourceRequest): number => Number(request.query.get("limit") ?? DEFAULT_LIMIT);

  /** PF-02 */
  function readPeople(state: FeedsState, request: SourceRequest, now: number): { items: DirectoryChange[]; hasMore: boolean } {
    const organisation = request.query.get("org");
    const since = Date.parse(request.query.get("changedSince") as string);
    const matching = state.readableChanges()
      .filter((change) => change.organisationName === organisation && Date.parse(change.changedAt) >= since && Date.parse(change.changedAt) <= now)
      .sort(byTimeThenItem((change) => change.changedAt));
    return { items: matching.slice(0, limitOf(request)), hasMore: matching.length > limitOf(request) };
  }

  /** PF-03: a consultation is listed as `itemKind: consultation` with its own item id. */
  function readPolicy(state: FeedsState, request: SourceRequest, now: number): { items: PolicyItem[]; hasMore: boolean } {
    const since = Date.parse(request.query.get("since") as string);
    const consultationsAsItems: PolicyItem[] = state.allConsultations().map((consultation) => ({
      itemId: consultation.itemId, itemKind: "consultation", title: consultation.title,
      organisationName: consultation.organisationName, publishedAt: consultation.opensAt, link: consultation.paper.link,
    }));
    const matching = [...state.allPolicyItems(), ...consultationsAsItems]
      .filter((item) => Date.parse(item.publishedAt) >= since && Date.parse(item.publishedAt) <= now)
      .sort(byTimeThenItem((item) => item.publishedAt));
    return { items: matching.slice(0, limitOf(request)), hasMore: matching.length > limitOf(request) };
  }

  /** PF-04: open means opensAt <= now < closesAt. */
  function readOpenConsultations(state: FeedsState, now: number): { items: Consultation[] } {
    const open = state.allConsultations().filter((consultation) => Date.parse(consultation.opensAt) <= now && now < Date.parse(consultation.closesAt));
    return { items: open.sort(byTimeThenItem((consultation) => consultation.opensAt)) };
  }

  return async function answer(request: SourceRequest, caller: SourceCaller): Promise<SourceReply> {
    const id = request.requestIdentifier;
    const route = ROUTES.find((candidate) => candidate.method === request.method && candidate.path === request.path);
    if (!route) return problemReply(404, "not_found", "There is no such operation", id);

    // PF-01 and PF-08: the reads are for the reading identity, the controls for the test persona.
    const allowedPersona = route.kind === "read" ? FEEDS_SERVICE_PERSONA_ID : TEST_PERSONA_ID;
    if (caller.personaId !== allowedPersona) return problemReply(403, "forbidden", "This identity may not use this operation", id);

    const state = stateOf(caller.run.runId);
    if (!state) return problemReply(500, "mock_error", "The run has no state", id);

    if (route.kind === "read") {
      const faultReply = await replyForCommonFault(caller.run.faultMode, faults, id);
      if (faultReply) return faultReply;
    }
    if (request.bodyProblem === "too_large") return problemReply(413, "body_too_large", "The body is over 4 KiB", id);
    const malformed = whyMalformed(route, request);
    if (malformed) return problemReply(400, "bad_request", malformed, id);

    const now = (caller.run.clock.now() ?? caller.run.time.now()).getTime();

    if (route.path === "/directory/feed-mode") {
      state.feedMode = request.body.mode as FeedMode;
      return { status: 204 };
    }
    if (route.path === "/status") {
      const description = describePublicFeedsMock();
      return {
        status: 200,
        body: {
          marker: "SIMULATED DATA", mockVersion: MOCK_VERSION, copiesInterface: description.copies, seedName: "sys-013",
          packVersion: state.packVersion, faultMode: caller.run.faultMode, feedMode: state.feedMode,
          counts: { directoryChanges: state.readableChanges().length, policyItems: state.allPolicyItems().length, consultations: state.allConsultations().length },
          requests: state.log.list(), unattributedRequests: dependencies.unattributedRequests(),
        },
      };
    }

    // The three reads. PF-05: a time after the simulated now is refused.
    const sentTime = route.path === "/directory/people" ? request.query.get("changedSince") : request.query.get("since");
    if (sentTime !== null && Date.parse(sentTime) > now) return problemReply(400, "bad_request", "The time is after the simulated now", id);

    const page = route.path === "/directory/people" ? readPeople(state, request, now)
      : route.path === "/policy/items" ? readPolicy(state, request, now)
        : readOpenConsultations(state, now);
    const duplicateOf = route.path === "/directory/people" ? state.duplicateOfPeople : state.duplicateOfPolicy;

    let items: unknown[] = page.items;
    if (caller.run.faultMode === "duplicate") items = withItemTwice(page.items as Array<{ itemId: string }>, duplicateOf);
    if (caller.run.faultMode === "bad_data") items = withBadElement(page.items, state.malformedPayload);
    return { status: 200, body: { ...page, items } };
  };
}
