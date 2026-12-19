// Required fields and choice values, retired reference values, and the defaults of a fresh run
// (T-DM-11, T-DM-12, T-DM-13; FR-025, FR-026, FR-027, NFR-DAT-06, BRU-09, FS-ADM-02).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ACCESS_SETTING_KEYS } from "../../data/synthetic/access-settings-seed";
import { ok, refusalOf } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const context = () => harness.as(EXECUTIVE);

describe("T-DM-11 RS-06 a missing required field and a value outside its list", () => {
  it("refuses an interaction with no subject, naming the field", async () => {
    const { subject, ...withoutSubject } = sample.interaction();
    void subject;
    expect(refusalOf(await harness.connector.createRecord(context(), "interaction", withoutSubject))).toEqual({ category: "bad_data", ruleId: "RS-06", fieldName: "subject" });
  });

  // F-034 (FR-026): interaction types are reference rows, so a value off the list is refused by RS-33, not RS-06.
  it("refuses a value outside its list, naming the field", async () => {
    const result = await harness.connector.createRecord(context(), "interaction", sample.interaction({ interactionType: "carrier-pigeon" }));
    expect(refusalOf(result)).toEqual({ category: "bad_data", ruleId: "RS-33", fieldName: "interactionType" });
  });

  it("saves nothing when it refuses", async () => {
    const before = harness.running.mock.rowCount(harness.running.run.runId, "srih_issues");
    await harness.connector.createRecord(context(), "issue", sample.issue({ issueType: "not-a-type" }));
    expect(harness.running.mock.rowCount(harness.running.run.runId, "srih_issues")).toBe(before);
  });
});

describe("T-DM-12 RS-07 a retired role is refused on a new link and kept on an old one", () => {
  it("refuses the new link, and the old link still holds the role", async () => {
    const role = ok(await harness.connector.createRecord(context(), "role", { name: "Synthetic retiring role", side: "stakeholder", active: true, order: 30 }));
    const person = ok(await harness.connector.createRecord(context(), "person", sample.person()));
    const meeting = ok(await harness.connector.createRecord(context(), "interaction", sample.interaction()));
    const link = { person: person.id, artefact: `interaction:${meeting.id}`, role: role.id, roleSource: "user" };
    const oldLink = ok(await harness.connector.createRecord(context(), "link", link));

    const current = ok(await harness.connector.readRecord(context(), "role", role.id, ["name"]));
    ok(await harness.connector.updateRecord(context(), "role", role.id, current.version, { active: false }));

    expect(refusalOf(await harness.connector.createRecord(context(), "link", link))).toEqual({ category: "bad_data", ruleId: "RS-07", fieldName: "role" });
    expect(ok(await harness.connector.readRecord(context(), "link", oldLink.id, ["role"])).role).toBe(role.id);
  });
});

describe("T-DM-13 a fresh run holds the nine FS section 5.4 defaults and no client roles", () => {
  it("holds the stakeholder roles, the group and the seven settings, and only a marked placeholder on the client side", async () => {
    // F-014 pack 2.6.0 adds one retired role and one retired group (FR-030 item 11, `active: false`). They are not
    // defaults, so the defaults are the active rows; the check of what they are is unchanged.
    const roles = ok(await harness.connector.listRecords(context(), "role", { fields: ["name", "side", "description", "active"] })).records
      .filter((role) => role.active !== false);
    const stakeholderRoles = roles.filter((role) => role.side === "stakeholder").map((role) => role.name).sort();
    expect(stakeholderRoles).toEqual(["Customer / developer", "Owner", "Policy setter", "Regulator"]);
    // The one client-side role is the placeholder of assumption A-03, marked as such.
    const clientRoles = roles.filter((role) => role.side === "client");
    for (const role of clientRoles) expect(String(role.description)).toContain("PLACEHOLDER");

    const groups = ok(await harness.connector.listRecords(context(), "stakeholder-group", { fields: ["name", "liveFromRelease", "active"] })).records
      .filter((group) => group.active !== false);
    expect(groups.map((group) => group.name)).toEqual(["ACT Government"]);

    const allSettings = ok(await harness.connector.listRecords(context(), "setting", { fields: ["key", "value"] })).records;
    // F-006 (T030) adds the seven access settings rows of its data-model section 5; they are checked by T028.
    const accessKeys: readonly string[] = ACCESS_SETTING_KEYS;
    expect(allSettings.filter((setting) => accessKeys.includes(String(setting.key))).map((setting) => setting.key).sort()).toEqual([...accessKeys].sort());
    // F-013 (DEC-F013-08, CR-F013-03) adds `records.listPageSize`; F-013's own tests check it, so it is left out here.
    // F-019 adds `ai.enabled`, seeded true so the simulated suite can ask (F-019 data-model section 4).
    expect(allSettings.filter((setting) => setting.key === "ai.enabled").map((setting) => setting.value)).toEqual(["true"]);
    // F-028 adds `assistant.suggestedQuestions` (the pane's suggested questions, FR-026); T-PANE tests check it.
    // F-016 (FR-005) adds `interaction.types`, which holds the interaction types; F-016's own tests check it.
    // F-023 adds the risk matrix and the two escalation contact lists; its own pack tests check them.
    const riskKeys = ["risks.matrix", "risks.escalationContacts.elt", "risks.escalationContacts.board"];
    // F-025 adds the priority weights and the needs-attention statuses; its own tests check them.
    const relationshipKeys = ["relationships.priorityWeights", "relationships.attentionStatuses"];
    // F-024 adds the document types, the allowed file types and the retention mapping; its own tests check them
    // (document-pack.test.ts, document-settings*.test.ts).
    const documentKeys = ["documents.types", "documents.allowedFileTypes", "documents.retentionMapping"];
    // F-034 adds the success-measure targets and the notification defaults (data-model sections 3 and 4); admin-pack.test.ts checks them.
    const adminKeys = allSettings.map((setting) => String(setting.key)).filter((key) => key.startsWith("measure.target.") || key.startsWith("notification."));
    // F-031 adds the four completeness lists (`dataQuality.completeness.*`, data-model section 2); its own pack tests check them.
    const dataQualityKeys = allSettings.map((setting) => String(setting.key)).filter((key) => key.startsWith("dataQuality.completeness."));
    // F-045 seeds its five policyWatch.* settings at their defaults; its own tests check them.
    const policyWatchKeys = allSettings.map((setting) => String(setting.key)).filter((key) => key.startsWith("policyWatch."));
    const otherFeatureKeys: readonly string[] = [...dataQualityKeys, ...policyWatchKeys, ...adminKeys, ...accessKeys, "records.listPageSize", "interaction.types", "ai.enabled", "assistant.suggestedQuestions", ...riskKeys, ...relationshipKeys, ...documentKeys];
    const settings = allSettings.filter((setting) => !otherFeatureKeys.includes(String(setting.key)));
    expect(Object.fromEntries(settings.map((setting) => [setting.key, setting.value]))).toEqual({
      "statusRating.scale": "Strong, Steady, Cooling, At risk",
      "sentiment.scale": "Positive, Neutral, Negative",
      "sensitivity.levels": "General, Sensitive, Ministerial – restricted",
      "review.months.personAndOrganisation": "6",
      "review.months.position": "3",
      "stale.days": "60",
      "commitment.reminders": expect.any(String),
    });
  });
});
