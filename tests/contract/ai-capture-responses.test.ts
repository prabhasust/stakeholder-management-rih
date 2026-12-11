// F-020 closing check (prompts/author-self-check.md, "Implement": responses match the contract exactly, by a structural
// validator, undeclared properties refused). What the two new doors answer, and the `ai` part the confirm door takes, are
// checked against `contracts/ai-capture-bff.openapi.yaml` with a JSON Schema validator, through the started system.
// Each schema first gets a control: the validator must refuse an undeclared property, so a pass is not silence.
//   requestCaptureProposal: 200 `shown`, 200 `switched_off`, 401, 404 (Problem body)
//   finishCaptureFollowUps: 200 FollowUpRun
//   confirm: the `ai` part the web sends is a ConfirmAiPart; one more property is refused by the schema
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  AI_BFF_CONTRACT, OTHER_ENGAGER, aiUsers, itemOwnedBy, openAndRequest, prepareAiCapture, requestProposal, setAiSwitch, startAiCaptureSystem,
  START_LIMIT, valuesOf,
} from "../helpers/ai-capture-door";
import { acceptingEverything, openWithProposal } from "../helpers/ai-capture-confirm";
import { runFollowUps } from "../helpers/ai-capture-commitments";
import { dereference } from "../helpers/openapi-refs";
import type { StartedSystem } from "../helpers/started-system";

const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);

/** The reasons `body` does not fit the named schema of the contract; empty when it fits. */
function problemsWith(schemaName: string, body: unknown): string[] {
  const check = ajv.compile(dereference(AI_BFF_CONTRACT, { $ref: `#/components/schemas/${schemaName}` }) as object);
  return check(body) ? [] : (check.errors ?? []).map((error) => `${error.instancePath} ${error.message}`);
}

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1 } = aiUsers();
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

describe("requestCaptureProposal answers exactly the contract", () => {
  it("200 shown is a CaptureProposalView; an undeclared property on the view or on a value is refused", async () => {
    const reply = await openAndRequest(system, U1, itemOwnedBy("CAP-C37", U1));
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.proposalState).toBe("shown");
    expect(valuesOf(reply).length, "the reply holds values, so the value schema was exercised").toBeGreaterThan(0);
    expect(problemsWith("CaptureProposalView", reply.body)).toEqual([]);

    expect(problemsWith("CaptureProposalView", { ...reply.body, extra: 1 }), "control: extra property on the view").not.toEqual([]);
    const withExtraValue = { ...reply.body, values: [{ ...valuesOf(reply)[0], extra: 1 }, ...valuesOf(reply).slice(1)] };
    expect(problemsWith("CaptureProposalView", withExtraValue), "control: extra property on a value").not.toEqual([]);
  });

  it("200 switched_off is a CaptureProposalView with no values", async () => {
    await setAiSwitch(system, false);
    const reply = await openAndRequest(system, U1, itemOwnedBy("CAP-C37", U1));
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toMatchObject({ proposalState: "switched_off", values: [] });
    expect(problemsWith("CaptureProposalView", reply.body)).toEqual([]);
  });

  it("404 for another user's item and 401 with no token are the contract's Problem, with no undeclared property", async () => {
    const itemId = itemOwnedBy("CAP-C37", U1);
    const notFound = await requestProposal(system, await system.tokenFor(OTHER_ENGAGER), itemId);
    expect(notFound.status, notFound.text).toBe(404);
    expect(problemsWith("Problem", notFound.body)).toEqual([]);

    const notSignedIn = await requestProposal(system, undefined, itemId);
    expect(notSignedIn.status, notSignedIn.text).toBe(401);
    expect(problemsWith("Problem", notSignedIn.body)).toEqual([]);
    expect(problemsWith("Problem", { ...notFound.body, extra: 1 }), "control: extra property on a Problem").not.toEqual([]);
  });
});

describe("finishCaptureFollowUps answers exactly the contract", () => {
  it("200 is a FollowUpRun; an undeclared property is refused", async () => {
    const reply = await runFollowUps(system, U1);
    expect(reply.status, reply.text).toBe(200);
    expect(problemsWith("FollowUpRun", reply.body)).toEqual([]);
    expect(problemsWith("FollowUpRun", { ...reply.body, extra: 1 }), "control: extra property").not.toEqual([]);
  });
});

describe("the confirm door's `ai` part is a ConfirmAiPart", () => {
  it("the part the request carries fits the schema; one more property does not", async () => {
    const opened = await openWithProposal(system, U1, itemOwnedBy("CAP-C37", U1));
    const { body } = acceptingEverything(opened);
    expect(problemsWith("ConfirmAiPart", body.ai)).toEqual([]);
    expect(problemsWith("ConfirmAiPart", { ...body.ai, extra: 1 }), "control: extra property on the part").not.toEqual([]);
  }, 120_000);
});
