// RS-13: scope and sensitivity never change after creation, from any writer (T-SCP-06; FR-014 d, NFR-SEC-D03,
// FS-ACC-03, FS-ACC-04; SC-012). This file calls the mock directly, as another writer would.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ok } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
const NETWORK_USER = "SEED-USER-001";
let harness: ConnectorHarness;
let direct: RunningRecordsMock;
beforeAll(async () => {
  harness = await startConnectorHarness();
  direct = harness.running;
});
afterAll(async () => { await harness.close(); });

const NETWORK = 100000000;
const RETAIL = 100000001;
const GENERAL = 100000000;
const RESTRICTED = 100000002;

describe("T-SCP-06 RS-13 a later change of scope or sensitivity is refused with the column named", () => {
  it("refuses tightening a position's sensitivity and moving its scope, and leaves the values and the child as they were", async () => {
    const context = harness.as(EXECUTIVE);
    const position = ok(await harness.connector.createRecord(context, "position", sample.position({ scope: "network", sensitivity: "general" })));
    const version = ok(await harness.connector.createRecord(context, "position-version", { position: position.id, versionNumber: 1, body: "Synthetic body" }));
    const path = `${API}/srih_positions(${position.id})`;

    const tighten = await direct.call(EXECUTIVE, "PATCH", path, { headers: { "If-Match": position.version }, body: { srih_sensitivity: RESTRICTED } });
    expect(tighten.status).toBe(400);
    expect(tighten.body.error.message).toMatch(/^SRIH:RS-13:srih_sensitivity/);
    const move = await direct.call(EXECUTIVE, "PATCH", path, { headers: { "If-Match": position.version }, body: { srih_scope: RETAIL } });
    expect(move.status).toBe(400);
    expect(move.body.error.message).toMatch(/^SRIH:RS-13:srih_scope/);

    const stored = await direct.call(EXECUTIVE, "GET", `${path}?$select=srih_scope,srih_sensitivity`);
    expect(stored.body).toMatchObject({ srih_scope: NETWORK, srih_sensitivity: GENERAL });

    // The child is still readable by a user who could see the position at creation, and still not by one who could not.
    expect(ok(await harness.connector.readRecord(harness.as(NETWORK_USER), "position-version", version.id, ["scope"])).scope).toBe("network");
    expect((await harness.connector.readRecord(harness.as("SEED-USER-003"), "position-version", version.id, ["scope"])).status).toBe("failure");
  });
});
