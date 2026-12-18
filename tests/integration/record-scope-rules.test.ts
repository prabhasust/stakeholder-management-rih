// Scope and sensitivity from creation: RS-01 (no-parent), RS-02 (child), RS-03 (link takes the stricter), and reference
// rows readable by everyone (T-SCP-01 to T-SCP-05; FR-014, NFR-SEC-D03, FS-ACC-03, FS-ACC-04; SC-012).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { entitySetOf } from "../../connectors/record-store/mapping";
import type { TableName } from "../../packages/canonical-model/types";
import { ok, refusalOf, seedRoleId } from "../support/records-model-fixtures";
import { createConfirmedInteraction } from "../support/records-confirmed-interaction";
import { sample, uniqueKeyword } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
const NETWORK_USER = "SEED-USER-001";
const RETAIL_USER = "SEED-USER-003";
const NO_SCOPE_USER = "SEED-USER-006";
// F-022 (RS-39): a version is created without its authors; the store sets them from the caller.
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const rowCount = (table: TableName): number => harness.running.mock.rowCount(harness.running.run.runId, entitySetOf(table));

const NO_PARENT_KINDS = {
  interaction: sample.interaction, commitment: sample.commitment, issue: sample.issue, risk: sample.risk,
  position: sample.position, organisation: sample.organisation, person: sample.person,
} as const;

describe("T-SCP-01 RS-01 a no-parent kind is refused without scope or sensitivity", () => {
  for (const [table, make] of Object.entries(NO_PARENT_KINDS)) {
    it(`${table}: names scope, then sensitivity, and saves nothing`, async () => {
      const context = harness.as(EXECUTIVE);
      const before = rowCount(table as TableName);
      const { scope, ...withoutScope } = make();
      const { sensitivity, ...withoutSensitivity } = make();
      void scope; void sensitivity;
      expect(refusalOf(await harness.connector.createRecord(context, table as TableName, withoutScope))).toEqual({ category: "bad_data", ruleId: "RS-01", fieldName: "scope" });
      expect(refusalOf(await harness.connector.createRecord(context, table as TableName, withoutSensitivity))).toEqual({ category: "bad_data", ruleId: "RS-01", fieldName: "sensitivity" });
      expect(rowCount(table as TableName)).toBe(before);
    });
  }
});

describe("T-SCP-02 RS-02 a child takes its parent's scope and sensitivity", () => {
  it("gives a position version and an assessment the values of their parent, and hides them from a user who cannot see the parent", async () => {
    const context = harness.as(EXECUTIVE);
    const position = ok(await harness.connector.createRecord(context, "position", sample.position({ scope: "retail-facing", sensitivity: "sensitive" })));
    const version = ok(await harness.connector.createRecord(context, "position-version", { position: position.id, versionNumber: 1, body: "Synthetic body" }));
    const person = ok(await harness.connector.createRecord(context, "person", sample.person({ scope: "retail-facing", sensitivity: "sensitive" })));
    const assessment = ok(await harness.connector.createRecord(context, "assessment", { stakeholder: `person:${person.id}` }));

    for (const [table, id] of [["position-version", version.id], ["assessment", assessment.id]] as const) {
      expect(ok(await harness.connector.readRecord(context, table, id, ["scope", "sensitivity"]))).toMatchObject({ scope: "retail-facing", sensitivity: "sensitive" });
      const hidden = await harness.connector.readRecord(harness.as(NETWORK_USER), table, id, ["scope"]);
      expect(refusalOf(hidden).category).toBe("not_found");
    }
  });
});

describe("T-SCP-03 RS-02 a child with a differing value is refused", () => {
  it("names the field and saves nothing", async () => {
    const context = harness.as(EXECUTIVE);
    const position = ok(await harness.connector.createRecord(context, "position", sample.position({ scope: "retail-facing", sensitivity: "sensitive" })));
    const before = rowCount("position-version");
    const child = { position: position.id, versionNumber: 1, body: "Synthetic body" };
    expect(refusalOf(await harness.connector.createRecord(context, "position-version", { ...child, scope: "network" })))
      .toEqual({ category: "bad_data", ruleId: "RS-02", fieldName: "scope" });
    expect(refusalOf(await harness.connector.createRecord(context, "position-version", { ...child, sensitivity: "general" })))
      .toEqual({ category: "bad_data", ruleId: "RS-02", fieldName: "sensitivity" });
    expect(rowCount("position-version")).toBe(before);
  });
});

describe("T-SCP-04 RS-03 a link takes the stricter sensitivity", () => {
  it("makes a link between a General interaction and a restricted person restricted, hidden from a user who cannot see the person", async () => {
    const context = harness.as(EXECUTIVE);
    const interaction = await createConfirmedInteraction(harness, context, { subject: uniqueKeyword("Linked") }, "retail-facing"); // confirmed: RS-20 hides a draft from other users
    const person = ok(await harness.connector.createRecord(context, "person", sample.person({ sensitivity: "restricted" })));
    const link = { person: person.id, artefact: `interaction:${interaction.id}`, role: seedRoleId("stakeholder"), roleSource: "user" };

    const saved = ok(await harness.connector.createRecord(context, "link", link));
    expect(ok(await harness.connector.readRecord(context, "link", saved.id, ["scope", "sensitivity"]))).toMatchObject({ scope: "network", sensitivity: "restricted" });

    const network = harness.as(NETWORK_USER);
    // The user can see the interaction but not the person, so the link is hidden by id and in a list.
    expect(ok(await harness.connector.readRecord(network, "interaction", interaction.id, ["subject"])).id).toBe(interaction.id);
    expect(refusalOf(await harness.connector.readRecord(network, "link", saved.id, ["scope"])).category).toBe("not_found");
    const listed = ok(await harness.connector.listRecords(network, "link", { where: { artefact: interaction.id }, fields: ["scope"] }));
    expect(listed.records).toEqual([]);

    expect(refusalOf(await harness.connector.createRecord(context, "link", { ...link, sensitivity: "general" })))
      .toEqual({ category: "bad_data", ruleId: "RS-03", fieldName: "sensitivity" });
  });
});

describe("T-SCP-05 RS-03 a link between a Network artefact and a Retail-facing person spans both scopes", () => {
  it("is visible only to the user who holds both scopes", async () => {
    const context = harness.as(EXECUTIVE);
    const interaction = ok(await harness.connector.createRecord(context, "interaction", sample.interaction()));
    const person = ok(await harness.connector.createRecord(context, "person", sample.person({ scope: "retail-facing" })));
    const saved = ok(await harness.connector.createRecord(context, "link", {
      person: person.id, artefact: `interaction:${interaction.id}`, role: seedRoleId("stakeholder"), roleSource: "user",
    }));
    expect(ok(await harness.connector.readRecord(context, "link", saved.id, ["scope"])).scope).toBe("network-and-retail-facing");
    for (const personaId of [NETWORK_USER, RETAIL_USER]) {
      expect(refusalOf(await harness.connector.readRecord(harness.as(personaId), "link", saved.id, ["scope"])).category).toBe("not_found");
    }
  });
});

describe("T-SCP-01 a hub-wide reference row is read by every seeded user", () => {
  it("lets all six users, including the administrator with no scope, read a role", async () => {
    const roleId = seedRoleId("stakeholder");
    for (const personaId of ["SEED-USER-001", "SEED-USER-002", "SEED-USER-003", "SEED-USER-004", "SEED-USER-005", NO_SCOPE_USER]) {
      const role = ok(await harness.connector.readRecord(harness.as(personaId), "role", roleId, ["name", "scope", "sensitivity"]));
      expect(role).toMatchObject({ scope: "hub-wide", sensitivity: "general" });
    }
  });
});
