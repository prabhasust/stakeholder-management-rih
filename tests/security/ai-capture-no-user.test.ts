// F-020 T027 (TS T-PRP-06; FR-002, FR-030, NFR-SEC-A11): no proposal request without a user.
//   - no bearer, or a token that fails sign-in: 401, no assistant call, no row, no AI query entry (DEC-F020-15)
//   - the port called with a service identity answers `forbidden` and the assistant is not called
//   - saving to the inbox and calendar matching make no assistant call: only a person opening an item asks for a proposal
// Written before the door (T037, T085 to T087): the 401 case fails until the door is routed.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../connectors/assistant/index";
import { createRequestContext } from "../../connectors/shared/request-context";
import { captureRequestOf } from "../helpers/ai-capture-connector";
import {
  aiUsers, allQueryEntries, captureCalls, itemOwnedBy, itemRow, logRowsOf, openItem, prepareAiCapture, requestProposal,
  startAiCaptureSystem, START_LIMIT,
} from "../helpers/ai-capture-door";
import { mockCalls } from "../helpers/assistant-ask";
import type { StartedSystem } from "../helpers/started-system";
import { aiPrompts } from "../support/ai-capture-pack";
import { captureUserOn, firstOf } from "../support/capture-calls";
import { runOverHttp } from "../support/capture-matching";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U2 } = aiUsers();
beforeEach(async () => { await prepareAiCapture(system, [U2]); }, 120_000);

describe("T-PRP-06 no proposal request without a user", () => {
  it.each([
    ["no bearer", undefined],
    ["a bearer that is not a token", "not-a-token"],
  ])("fr_030 %s: 401, no assistant call, no row, no AI query entry, and the item is as it was", async (_name, token) => {
    const itemId = itemOwnedBy("CAP-C37", U1);
    const before = { state: itemRow(system, itemId).srih_aiproposal ?? null, entries: allQueryEntries(system).length };
    const reply = await requestProposal(system, token, itemId);
    expect(reply.status, reply.text).toBe(401);
    expect(reply.body?.type).toBe("urn:srih:problem:not_signed_in");
    expect(mockCalls(system), "no call of any kind to the assistant").toHaveLength(0);
    expect(logRowsOf(system, itemId)).toHaveLength(0);
    expect(allQueryEntries(system)).toHaveLength(before.entries);
    expect(itemRow(system, itemId).srih_aiproposal ?? null).toEqual(before.state);
  });

  it("fr_030 the port called with a service identity answers forbidden and the assistant is not called", async () => {
    const connector = createAssistantConnector({
      variables: { CON11_MODE: "simulated", CON11_SIMULATED_URL: system.assistant.url, CON11_MOCK_RUN_CREDENTIAL: system.assistant.runCredential },
      trustedCertificatePem: system.assistant.certificatePem,
    });
    const [prompt] = aiPrompts();
    const result = await connector.proposeCaptureFields(captureRequestOf(prompt), {
      identity: { kind: "service", reference: "hub-service" }, userToken: system.assistant.tokenFor(U1), requestContext: createRequestContext(),
    });
    expect(result.status).toBe("failure");
    expect(result.status === "failure" ? result.error.category : "").toBe("forbidden");
    expect(mockCalls(system)).toHaveLength(0);
  });

  it("fr_030 saving to the inbox and a calendar matching run make no assistant call, and no proposal is stored", async () => {
    // DEC-F034-COORD-11 (the owner as security lead chose "B: before and after count"): the seed may hold AI suggestions
    // (F-034 seeds some for its usage figures), so the rows are read before the save and the run, and the check is that
    // they add none. Any row the save or the run adds still fails it, whatever the seed holds.
    const suggestionIds = () => system.records.readRows("srih_aisuggestions").map((row) => String(row.srih_aisuggestionid)).sort();
    const suggestionsBefore = suggestionIds();
    const email = firstOf("CAP-C01");
    const saved = await (await captureUserOn(system, email.userId)).save(email.reference);
    expect(saved.status, saved.text).toBeLessThan(300);
    const matched = await runOverHttp(system, U2);
    expect(matched.status, matched.text).toBe(200);
    expect(mockCalls(system), "the assistant is asked nothing by save or matching").toHaveLength(0);
    expect(captureCalls(system)).toHaveLength(0);
    expect(suggestionIds()).toEqual(suggestionsBefore);
  });

  it("fr_030 opening an item (F-018's door) asks the assistant nothing either: only the proposal door does", async () => {
    const opened = await openItem(system, await system.tokenFor(U1), itemOwnedBy("CAP-C37", U1));
    expect(opened.status).toBe(200);
    expect(mockCalls(system)).toHaveLength(0);
  });
});
