// T110 (FR-031, FR-035, SYN-KEY-04, SYN-KEY-06; SC-005): the identity answer key says what each seeded item is for and what should happen.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { builtDirectoryPack } from "../helpers/directory-build";

const key = () => builtDirectoryPack().directory.answerKey;
const dataModel = readFileSync("specs/004-sign-in-with-entra/data-model.md", "utf8");

/** The test identifiers the data model lists under "Test identifiers (FR-031)". */
const listedTestIds = [...dataModel.slice(dataModel.indexOf("Test identifiers (FR-031)")).split("The answer key is never loaded")[0].matchAll(/`([A-Za-z0-9_-]+)`/g)].map((match) => match[1]);
const entryFor = (itemId: string) => key().entries.find((entry) => entry.itemId === itemId);

describe("identity answer key", () => {
  it("passes contracts/identity-answer-key.schema.json", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync("specs/004-sign-in-with-entra/contracts/identity-answer-key.schema.json", "utf8")) as object);
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 2))).toBe(true);
  });

  it("names the pack and seed it belongs to", () => {
    expect(key()).toMatchObject({ packId: builtDirectoryPack().pack.packId, packVersion: builtDirectoryPack().pack.packVersion, seedName: "sys-001" });
  });

  it("has an entry for every directory item, each seeded into SYS-001", () => {
    const itemIds = builtDirectoryPack().pack.items.filter((item) => item.kind === "directory").map((item) => item.itemId);
    for (const itemId of itemIds) expect(entryFor(itemId)?.seededBackends, itemId).toEqual(["SYS-001"]);
  });

  it("records the account kind and the expected outcome of each of the 70 accounts", () => {
    const accounts = key().entries.filter((entry) => entry.accountKind);
    expect(accounts).toHaveLength(70);
    const expected = { hub_user_active: "signed_in", no_hub_group: "not_allowed", disabled_leaver: "not_signed_in", gov_sim_mailbox: "not_signed_in" } as const;
    // G02 decision (F-010 convergence feedback 1): an active hub account whose groups grant no sign-in role (the
    // board reader, F-010 FR-025 and D1) is refused as not_allowed. The roles come from the shell answer key of the same build.
    const holdsNoRole = new Set(builtDirectoryPack().shellAnswerKey.entries.filter((entry) => entry.roleIds.length === 0).map((entry) => entry.itemId));
    const expectedFor = (entry: (typeof accounts)[number]) =>
      entry.accountKind === "hub_user_active" && holdsNoRole.has(entry.itemId) ? "not_allowed" : expected[entry.accountKind as keyof typeof expected];
    for (const entry of accounts) expect(entry.expectedOutcome, entry.itemId).toBe(expectedFor(entry));
    // The exception stays narrow: the two board readers, and no other active hub account.
    expect(accounts.filter((entry) => entry.accountKind === "hub_user_active" && entry.expectedOutcome === "not_allowed")).toHaveLength(2);
  });

  describe("schema rule for an active hub account (1.1.0, additive)", () => {
    const schema = () => {
      const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
      addFormats(ajv);
      return ajv.compile(JSON.parse(readFileSync("specs/004-sign-in-with-entra/contracts/identity-answer-key.schema.json", "utf8")) as object);
    };
    const keyWith = (expectedOutcome: string) => ({
      packId: "srih-local-pack", packVersion: "2.3.0", seedName: "sys-001",
      entries: [{ itemId: "DIR-USER-999", accountKind: "hub_user_active", expectedOutcome, seededBackends: ["SYS-001"], connectorTests: [{ testId: "FR-035-account-kind", expectedResult: `Outcome ${expectedOutcome}` }] }],
    });

    it("accepts signed_in for an account that holds a sign-in role", () => {
      expect(schema()(keyWith("signed_in"))).toBe(true);
    });

    it("accepts not_allowed for an account that holds no sign-in role", () => {
      expect(schema()(keyWith("not_allowed"))).toBe(true);
    });

    it("still refuses not_signed_in for an active hub account", () => {
      expect(schema()(keyWith("not_signed_in"))).toBe(false);
    });
  });

  it("uses every connector test identifier of the data model, each with an expected result", () => {
    expect(listedTestIds.length).toBe(17);
    const used = new Set(key().entries.flatMap((entry) => entry.connectorTests.map((test) => test.testId)));
    for (const testId of listedTestIds) expect(used.has(testId), testId).toBe(true);
    for (const entry of key().entries) for (const test of entry.connectorTests) expect(test.expectedResult.length, `${entry.itemId} ${test.testId}`).toBeGreaterThan(0);
  });

  it("has an entry per seeded item each connector test uses: users for the list-users test, groups for list-groups, memberships for list-members", () => {
    const itemsFor = (testId: string) => key().entries.filter((entry) => entry.connectorTests.some((test) => test.testId === testId)).map((entry) => entry.itemId);
    expect(itemsFor("CON-01-contract-list-users").every((id) => id.startsWith("DIR-USER-"))).toBe(true);
    expect(itemsFor("CON-01-contract-list-users")).toHaveLength(70);
    expect(itemsFor("CON-01-contract-list-groups").every((id) => id.startsWith("DIR-GROUP-"))).toBe(true);
    expect(itemsFor("CON-01-contract-list-members").every((id) => id.startsWith("DIR-MEMBER-"))).toBe(true);
    expect(itemsFor("CON-01-fault-duplicate")).toContain("FAULT-SYS-001-DUPLICATE");
    expect(itemsFor("CON-01-fault-bad_data")).toContain("FAULT-SYS-001-MALFORMED");
  });

  it("says the major projects lead is not signed in and the connections manager is not allowed", () => {
    const byRole = (role: string) => builtDirectoryPack().pack.items.find((item) => item.directory?.storylineRole === role)?.itemId ?? "";
    expect(entryFor(byRole("major-projects-lead"))?.expectedOutcome).toBe("not_signed_in");
    expect(entryFor(byRole("connections-manager"))?.expectedOutcome).toBe("not_allowed");
    expect(entryFor(byRole("new-starter"))?.expectedOutcome).toBe("signed_in");
  });
});
