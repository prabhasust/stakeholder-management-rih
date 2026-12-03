// Feedback pr-1 item 6 (FR-008, FR-012, NFR-INT-03): the adapters look before they write, and two writers can both
// look before either writes. The records mock enforces the alternate key of each table, so the second create with
// the same key is refused as a duplicate, and the adapters read that refusal as "already written".
// Each test starts its own mock, so a row left by another test cannot hide a second row.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SecurityEvent } from "../../packages/security-domain/src/ports";
import { createDataverseElevationRecordStore } from "../../services/background/src/adapters/dataverse-elevation-store";
import { createDataverseSecurityEventOutbox } from "../../services/background/src/adapters/dataverse-outbox";
import { createDataverseReadCursorStore } from "../../services/background/src/adapters/dataverse-read-cursor";
import { API } from "../support/records-mock-client";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const HUB_SERVICE = "SEED-USER-004";
const AT = "2026-12-01T09:00:00.000Z";

let harness: ConnectorHarness;
beforeEach(async () => { harness = await startConnectorHarness(); });
afterEach(async () => { await harness.close(); });

const deps = () => ({ port: harness.connector, callContext: () => harness.as(HUB_SERVICE) });
const rowsOf = async (entitySet: string, column: string) =>
  (await harness.running.call(HUB_SERVICE, "GET", `${API}/${entitySet}?$select=${column}`)).body.value as unknown[];

const event: SecurityEvent = {
  time: AT, source: "srih-hub", type: "privilege.elevated", user: "synthetic-requester-1", scope: "hub",
  sensitivity: "general", record: { table: "srih_elevationrequest", id: "11111111-1111-4111-8111-111111111111" }, result: "allowed", detail: "step=requested",
};

describe("the records mock enforces the alternate key of the four tables", () => {
  it("refuses a second create with the same key as a conflict, and keeps the first row", async () => {
    const fields = { eventKey: "key-1", event: JSON.stringify(event), status: "pending", attempts: 0, nextAttemptAt: AT };
    const first = await harness.connector.createRecord(harness.as(HUB_SERVICE), "security-event-outbox", fields);
    const second = await harness.connector.createRecord(harness.as(HUB_SERVICE), "security-event-outbox", fields);

    expect(first.status).toBe("success");
    expect(second).toMatchObject({ status: "failure", error: { category: "conflict" } });
    expect(await rowsOf("srih_securityeventoutboxes", "srih_eventkey")).toHaveLength(1);
  });

  it("refuses a second cursor row for the same feed", async () => {
    const context = harness.as(HUB_SERVICE);
    await harness.connector.createRecord(context, "read-cursor", { feed: "requests", updatedAt: AT });
    const second = await harness.connector.createRecord(context, "read-cursor", { feed: "requests", updatedAt: AT });
    expect(second).toMatchObject({ status: "failure", error: { category: "conflict" } });
  });
});

describe("two concurrent writers leave exactly one row", () => {
  it("outbox: two inserts of one key give one 'inserted', one 'duplicate' and one row", async () => {
    const outbox = createDataverseSecurityEventOutbox(deps());

    const results = await Promise.all([outbox.insert("elevation:90", event, AT), outbox.insert("elevation:90", event, AT)]);

    expect([...results].sort()).toEqual(["duplicate", "inserted"]);
    expect(await rowsOf("srih_securityeventoutboxes", "srih_eventkey")).toHaveLength(1);
  });

  it("cursor: two first saves for one feed leave one row, holding a saved cursor", async () => {
    const cursors = createDataverseReadCursorStore(deps());

    await Promise.all([
      cursors.save("requests", { cursor: "a", updatedAt: AT }),
      cursors.save("requests", { cursor: "b", updatedAt: AT }),
    ]);

    expect(await rowsOf("srih_readcursors", "srih_feed")).toHaveLength(1);
    expect(["a", "b"]).toContain((await cursors.read("requests"))?.cursor);
  });

  it("audit: two appends of one request give one success, one refusal and one row", async () => {
    const audit = createDataverseElevationRecordStore(deps());
    const request = {
      requestId: "11111111-1111-4111-8111-111111111111", requesterId: "synthetic-requester-1", role: "support_admin",
      scopesOpened: ["network"], levelsOpened: ["sensitive" as const], reason: "Synthetic reason", requestedMinutes: 30, submittedAt: AT,
    };

    const results = await Promise.allSettled([audit.appendRequest(request), audit.appendRequest(request)]);

    expect(results.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await rowsOf("srih_elevationrequests", "srih_requestid")).toHaveLength(1);
  });
});
