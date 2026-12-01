// FR-016, FR-019, NFR-INT-08, NFR-INT-13, SIM-CON-08, SIM-MCK-10 (threat T-21): only what the target is approved for goes out.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import { buildCon01 } from "../helpers/con01-harness";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { HUB_GROUP_ID } from "../helpers/mini-identity-seed";

let identity: IdentityMockHarness;
beforeAll(async () => { identity = await startIdentityMockForTest(); });
afterAll(async () => { await identity.close(); });

const sendable = ["$select", "$top", "$skiptoken"];

describe("CON-01 outbound data", () => {
  it("sends the request identifier and the $select field names, and nothing else", async () => {
    const { connector, requests } = buildCon01(identity);
    const context = createRequestContext();
    await connector.listGroupMembers(HUB_GROUP_ID, context);
    const reads = requests.filter((request) => request.method === "GET");
    expect(reads.length).toBeGreaterThan(0);
    for (const read of reads) {
      expect(read.headers["client-request-id"]).toBe(context.requestIdentifier);
      expect(Object.keys(read.headers).sort()).toEqual(["accept", "authorization", "client-request-id"]);
      for (const name of new URL(read.url).searchParams.keys()) expect(sendable).toContain(name);
    }
  });

  it("drops a field of a class the target is not approved for, logs the omission, and does not make the call", async () => {
    // The group identifier is general-personal. A target approved for general only must not receive it.
    const { connector, requests, diagnostics } = buildCon01(identity, { settings: { approvedDataClasses: ["general"] } });
    const result = await connector.listGroupMembers(HUB_GROUP_ID, createRequestContext());
    expect(result.status).toBe("failure");
    if (result.status === "failure") {
      expect(result.error.omittedFieldNames).toEqual(["groupObjectId"]);
    }
    expect(diagnostics[0].omittedFieldNames).toEqual(["groupObjectId"]);
    expect(requests.some((request) => request.url.includes(HUB_GROUP_ID))).toBe(false);
  });

  it("a listing with no record value to send needs no personal class: field names and the identifier are metadata", async () => {
    const { connector } = buildCon01(identity, { settings: { approvedDataClasses: ["general-personal"] } });
    const result = await connector.listUsers(createRequestContext());
    expect(result.status).toBe("success");
  });
});
