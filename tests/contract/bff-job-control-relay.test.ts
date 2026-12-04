// T032 (TS-F009-JOB-04; FR-002, threat T-18): every relay reply is one the relay contract declares for its operation
// and status, and its body validates against the schema the contract names there, undeclared properties refused.
// The contract points at F-012's schemas and at the backend's Problem in other files; this test follows each `$ref`
// to its file and compiles the named schema there. Replies come from F-012's real background service through the
// relay (tests/support/f009-relay-world.ts): its successes, its own 404 and 409, and the backend's 400, 401, 403, 503.
import { randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { holdOneItemAside, JOB_ID } from "../support/background-helpers";
import { changesOfKind } from "../support/f009-change-world";
import { actionsOn, relay, startRelayWorld, type RelayWorld, type SentRelay } from "../support/f009-relay-world";
import { compileOpenApiSchema, loadOpenApi, resolveRef, type OpenApiDocument, type Validator } from "../helpers/contract-validator";

const CONTRACT_FOLDER = "specs/009-joiners-movers-and-leavers/contracts";
const CONTRACT_FILE = "bff-job-control-relay.openapi.yaml";
const relayContract = loadOpenApi(CONTRACT_FILE, CONTRACT_FOLDER);

interface SchemaRef { $ref?: string; oneOf?: SchemaRef[] }

/** One validator per schema a `$ref` names, following the ref into another contract file when it points there. */
function validatorFor(ref: string, fromFolder: string, fromDocument: OpenApiDocument): Validator {
  const [file, pointer] = ref.split("#");
  const folder = file === "" ? fromFolder : dirname(join(fromFolder, file));
  const document = file === "" ? fromDocument : loadOpenApi(file.split("/").at(-1)!, folder);
  const schemaName = pointer.split("/").at(-1)!;
  const schema = (document.components.schemas as Record<string, SchemaRef>)[schemaName];
  // AnyProblem is a oneOf of two problems in two files: a body passes when it is exactly one of them.
  if (schema.oneOf) {
    const checks = schema.oneOf.map((option) => validatorFor(option.$ref!, folder, document));
    const either = ((value: unknown) => checks.filter((check) => check(value)).length === 1) as Validator;
    return either;
  }
  return compileOpenApiSchema(document, schemaName);
}

/** The operation the relay contract declares for this method and concrete path. */
function operationFor(method: string, path: string): { operationId: string; responses: Record<string, unknown> } {
  for (const [template, item] of Object.entries(relayContract.paths)) {
    const pattern = new RegExp(`^${template.replace(/\{[^}]+\}/g, "[^/]+")}$`);
    const operation = (item as Record<string, { operationId: string; responses: Record<string, unknown> }>)[method.toLowerCase()];
    if (pattern.test(path) && operation) return operation;
  }
  throw new Error(`The relay contract declares no ${method} ${path}.`);
}

/** Checks one reply: its status is declared for the operation, and its body validates against that response's schema. */
function expectDeclared(method: string, path: string, sent: SentRelay): void {
  const operation = operationFor(method, path.replace(/\?.*$/, ""));
  const status = String(sent.reply.status);
  const declared = operation.responses[status];
  expect(declared, `${operation.operationId} declares ${status}`).toBeDefined();
  const response = resolveRef(relayContract, declared as { $ref: string }) as { content?: Record<string, { schema: SchemaRef }> };
  const content = Object.values(response.content ?? {})[0];
  expect(content, `${operation.operationId} ${status} has a body schema`).toBeDefined();
  const validate = validatorFor(content.schema.$ref!, CONTRACT_FOLDER, relayContract);
  expect(validate(sent.reply.json()), `${operation.operationId} ${status}: ${JSON.stringify(validate.errors ?? sent.reply.json())}`).toBe(true);
}

/**
 * CONTRACT GAP, recorded in implementation-notes.md for a change request (not fixed here: the contract is approved).
 * BadRequest's description says the backend answers its own 400 on any relay route whose input breaks a limit, but
 * only relayGetRun and relaySendBackHeldAsideItem list BadRequest (G3 carry-in 2). These operations list 400 only as
 * F-012's relayed Problem, or no 400 at all. Their backend 400 is checked against the backend's Problem instead, and
 * the list is exact: an operation that gains BadRequest must leave it, so the gap cannot hide.
 */
const BACKEND_400_NOT_DECLARED = [
  "relayListJobs", "relayStartJobNow", "relayListRuns", "relayListHeldAsideItems", "relayDiscardHeldAsideItem", "relayReadHeldAsideContent",
];
const backendProblem = validatorFor("bff-access-change.openapi.yaml#/components/schemas/Problem", CONTRACT_FOLDER, relayContract);

/** A backend 400: validated as declared where the contract lists BadRequest, else against the backend Problem (gap). */
function expectBackend400(method: string, path: string, sent: SentRelay): void {
  expect(sent.reply.status).toBe(400);
  const operation = operationFor(method, `${RELAY_PREFIX}${path}`.replace(/\?.*$/, ""));
  const declared = operation.responses["400"] as { $ref?: string } | undefined;
  if (declared?.$ref === "#/components/responses/BadRequest") {
    expect(BACKEND_400_NOT_DECLARED).not.toContain(operation.operationId);
    expectDeclared(method, `${RELAY_PREFIX}${path}`, sent);
    return;
  }
  expect(BACKEND_400_NOT_DECLARED, operation.operationId).toContain(operation.operationId);
  expect(backendProblem(sent.reply.json()), JSON.stringify(sent.reply.json())).toBe(true);
}

const LEAVER_REMOVED = changesOfKind("leaver_removed")[0];
const LEAVER_DISABLED = changesOfKind("leaver_disabled")[0];

let started: RelayWorld;
let administratorToken: string;
let heldItemRef: string;
beforeAll(async () => {
  started = await startRelayWorld([LEAVER_REMOVED, LEAVER_DISABLED]);
  heldItemRef = (await holdOneItemAside(started.background)).itemRef;
  administratorToken = started.world.tokenFor(LEAVER_REMOVED.directoryObjectId);
});
afterAll(async () => { await started.close(); });

const RELAY_PREFIX = "/api/job-control/v1";

async function send(method: "GET" | "POST", path: string, token: string, options: Parameters<typeof relay>[4] = {}): Promise<SentRelay> {
  const sent = await relay(started, method, path, token, options);
  await started.background.service.idle();
  expectDeclared(method, `${RELAY_PREFIX}${path}`, sent);
  return sent;
}

describe("TS-F009-JOB-04 FR-002 relayed replies validate against the relay contract", () => {
  it("TS-F009-JOB-04 FR-002 F-012's successes for every operation, relayed", async () => {
    const replies = [
      await send("GET", "/jobs", administratorToken),
      await send("GET", `/jobs/${JOB_ID}/runs`, administratorToken),
      await send("GET", "/held-aside-items", administratorToken),
      await send("POST", `/jobs/${JOB_ID}/runs`, administratorToken),
    ];
    const runs = replies[1].reply.json() as { runs?: Array<{ runId: string }> };
    const runId = runs.runs?.[0]?.runId;
    expect(runId).toBeDefined();
    replies.push(await send("GET", `/runs/${runId}`, administratorToken));
    replies.push(await send("POST", `/held-aside-items/${heldItemRef}/send-back`, administratorToken));
    expect(replies.map((sent) => sent.reply.status)).toEqual([200, 200, 200, 202, 200, 202]);
  });

  it("TS-F009-JOB-04 FR-002 F-012's own 404 and 409, relayed unchanged", async () => {
    expect((await send("GET", `/runs/${randomUUID()}`, administratorToken)).reply.status).toBe(404);
    expect((await send("POST", "/held-aside-items/no-such-item/discard", administratorToken, { body: { reasonCategory: "other" } })).reply.status).toBe(404);
  });

  it("TS-F009-JOB-04 the backend's 400 before anything is forwarded", async () => {
    const arrivalsBefore = started.arrivals.length;
    const cases: Array<{ method: "GET" | "POST"; path: string; options?: Parameters<typeof relay>[4] }> = [
      { method: "GET", path: "/runs/not-a-uuid" },
      { method: "POST", path: "/held-aside-items/bad%20ref/send-back" },
      { method: "POST", path: `/held-aside-items/${heldItemRef}/send-back`, options: { idempotencyKey: null } },
      { method: "POST", path: `/held-aside-items/${heldItemRef}/send-back`, options: { idempotencyKey: "short" } },
      { method: "POST", path: `/held-aside-items/${heldItemRef}/send-back`, options: { body: { unexpected: true } } },
      { method: "GET", path: "/jobs?pageSize=5" },
      { method: "GET", path: `/jobs/${JOB_ID}/runs?pageSize=0` },
      { method: "GET", path: "/held-aside-items?other=1" },
      { method: "POST", path: `/held-aside-items/${heldItemRef}/discard` },
    ];
    for (const sentCase of cases) {
      const sent = await relay(started, sentCase.method, sentCase.path, administratorToken, sentCase.options);
      expectBackend400(sentCase.method, sentCase.path, sent);
    }
    expect(started.arrivals.length).toBe(arrivalsBefore);
  });

  it("TS-F009-JOB-04 FR-003 the backend's 401 and 403, and 503 once membership cannot be confirmed", async () => {
    const disabledToken = started.world.tokenFor(LEAVER_DISABLED.directoryObjectId);
    started.world.at(5);
    started.world.directory.apply(LEAVER_DISABLED);
    started.world.directory.apply(LEAVER_REMOVED);
    expect((await started.world.pickup.runNow()).kind).toBe("succeeded");
    expect((await send("GET", "/jobs", disabledToken)).reply.status).toBe(401);
    expect((await send("POST", `/jobs/${JOB_ID}/runs`, disabledToken)).reply.status).toBe(401);
    expect((await send("GET", "/jobs", administratorToken)).reply.status).toBe(403);
    expect((await send("POST", `/held-aside-items/${heldItemRef}/discard`, administratorToken, { body: { reasonCategory: "other" } })).reply.status).toBe(403);

    started.world.pickup.stop();
    started.world.at(65);
    expect((await send("GET", "/held-aside-items", administratorToken)).reply.status).toBe(503);
    expect((await send("POST", `/held-aside-items/${heldItemRef}/send-back`, administratorToken)).reply.status).toBe(503);
  });
});
