// Link rules: one role per link, the role's side matches the person, an interaction is confirmed only with its people,
// and one person may hold two roles in one meeting (T-DM-02 to T-DM-05; FR-016, FR-017, FR-018, FS-DM-01, FS-DM-02, FS-DM-03, FS-DM-04; SC-005).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ok, refusalOf, seedRoleId, seedRoleIdByName } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
// Hub user rows that no seeded person holds, one for each internal person a test makes (a hub user has one internal person).
let nextHubUser = 100;
const freshHubUser = (): string => `00000000-0000-4000-8000-${String((nextHubUser += 1)).padStart(12, "0")}`;
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const context = () => harness.as(EXECUTIVE);
const external = async () => ok(await harness.connector.createRecord(context(), "person", sample.person())).id;
const internal = async () => ok(await harness.connector.createRecord(context(), "person", sample.person({ personType: "internal", hubUser: freshHubUser() }))).id;
const interaction = async (fields = {}) => ok(await harness.connector.createRecord(context(), "interaction", sample.interaction(fields)));
const link = (person: string, interactionId: string, role: unknown) => ({ person, artefact: `interaction:${interactionId}`, role, roleSource: "user" });
const linkCount = (interactionId: string) => harness.connector.listRecords(context(), "link", { where: { artefact: interactionId }, fields: ["role"] })
  .then((result) => ok(result).records.length);

describe("T-DM-02 RS-04 a link has exactly one role", () => {
  it("refuses a link with no role and a link with two roles, and saves nothing", async () => {
    const meeting = await interaction();
    const person = await external();
    const noRole = { person, artefact: `interaction:${meeting.id}`, roleSource: "user" };
    expect(refusalOf(await harness.connector.createRecord(context(), "link", noRole)).ruleId).toBe("RS-04");
    const twoRoles = link(person, meeting.id, [seedRoleId("stakeholder"), seedRoleIdByName("Regulator")]);
    expect(refusalOf(await harness.connector.createRecord(context(), "link", twoRoles))).toEqual({ category: "bad_data", ruleId: "RS-04", fieldName: "role" });
    expect(await linkCount(meeting.id)).toBe(0);
  });
});

describe("T-DM-03 RS-04 the role's side matches the person's type", () => {
  it("refuses a Client-side role on an external person and a Stakeholder-side role on an internal person", async () => {
    const meeting = await interaction();
    const wrongForExternal = link(await external(), meeting.id, seedRoleId("client"));
    const wrongForInternal = link(await internal(), meeting.id, seedRoleId("stakeholder"));
    expect(refusalOf(await harness.connector.createRecord(context(), "link", wrongForExternal))).toEqual({ category: "bad_data", ruleId: "RS-04", fieldName: "role" });
    expect(refusalOf(await harness.connector.createRecord(context(), "link", wrongForInternal))).toEqual({ category: "bad_data", ruleId: "RS-04", fieldName: "role" });
    expect(await linkCount(meeting.id)).toBe(0);
  });
});

describe("T-DM-04 RS-05 an interaction is confirmed only with its people", () => {
  const confirm = async (id: string, version: string) => harness.connector.updateRecord(context(), "interaction", id, version, { status: "confirmed" });

  it("stays Draft without an internal link, and without an external link unless its type is set as internal only", async () => {
    const meeting = await interaction();
    expect(refusalOf(await confirm(meeting.id, meeting.version))).toEqual({ category: "bad_data", ruleId: "RS-05", fieldName: "status" });

    ok(await harness.connector.createRecord(context(), "link", link(await internal(), meeting.id, seedRoleId("client"))));
    const stillRefused = await confirm(meeting.id, meeting.version);
    expect(refusalOf(stillRefused).ruleId).toBe("RS-05");
    expect(ok(await harness.connector.readRecord(context(), "interaction", meeting.id, ["status"])).status).toBe("draft");

    ok(await harness.connector.createRecord(context(), "link", link(await external(), meeting.id, seedRoleId("stakeholder"))));
    ok(await confirm(meeting.id, meeting.version));
    expect(ok(await harness.connector.readRecord(context(), "interaction", meeting.id, ["status"])).status).toBe("confirmed");
  });

  it("confirms an interaction of an internal-only type with an internal link alone", async () => {
    // FS-DM-02: whether a type is "internal only" is a setting. The mock reads the list from this setting row.
    ok(await harness.connector.createRecord(context(), "setting", { key: "interaction.internalOnlyTypes", value: "workshop" }));
    const workshop = await interaction({ interactionType: "workshop" });
    ok(await harness.connector.createRecord(context(), "link", link(await internal(), workshop.id, seedRoleId("client"))));
    ok(await confirm(workshop.id, workshop.version));
  });

  it("refuses an interaction created as Confirmed with no links", async () => {
    expect(refusalOf(await harness.connector.createRecord(context(), "interaction", sample.interaction({ status: "confirmed" }))).ruleId).toBe("RS-05");
  });
});

describe("T-DM-05 one person in two roles and two other people keep every link", () => {
  it("holds four links, each with its own role", async () => {
    const meeting = await interaction();
    const first = await external();
    const roles = [seedRoleIdByName("Owner"), seedRoleIdByName("Regulator")];
    const links = [link(first, meeting.id, roles[0]), link(first, meeting.id, roles[1]), link(await external(), meeting.id, roles[0]), link(await external(), meeting.id, roles[1])];
    for (const fields of links) ok(await harness.connector.createRecord(context(), "link", fields));

    const held = ok(await harness.connector.listRecords(context(), "link", { where: { artefact: meeting.id }, fields: ["person", "role"] })).records;
    expect(held).toHaveLength(4);
    expect(held.filter((record) => record.person === first).map((record) => record.role).sort()).toEqual([...roles].sort());
  });
});
