// Helpers for the F-005 record-rule tests: the roles and people of the seed, and short readers of a connector result.
// All values are synthetic.
import { expect } from "vitest";
import { loadRecordsSeed } from "./records-fixtures";
import type { ConnectorResult } from "../../connectors/shared/result";

type Seed = ReturnType<typeof loadRecordsSeed>["records"][number];

/** The value of a successful result; the test fails if the call failed. */
export function ok<T>(result: ConnectorResult<T>): T {
  expect(result.status === "success" ? "success" : `failure: ${result.error.category} ${result.error.ruleId ?? ""} ${result.error.fieldName ?? ""}`).toBe("success");
  return (result as { value: T }).value;
}

/** What a refused call tells its caller. */
export function refusalOf(result: ConnectorResult<unknown>): { category: string; ruleId?: string; fieldName?: string } {
  if (result.status !== "failure") throw new Error("The call was accepted but should have been refused");
  const { category, ruleId, fieldName } = result.error;
  return { category, ...(ruleId ? { ruleId } : {}), ...(fieldName ? { fieldName } : {}) };
}

function seedRowsOf(entitySet: string): Seed[] {
  return loadRecordsSeed().records.filter((record) => record.mockSeedForm["@srih.entitySet"] === entitySet && !record.mockSeedForm.faultFixtureId);
}

/** An active role of the seed on the given side. */
export function seedRoleId(side: "stakeholder" | "client", name?: string): string {
  const role = seedRowsOf("srih_roles").find((row) => row.mockSeedForm.srih_side === side && (name === undefined || row.mockSeedForm.srih_name === name));
  if (!role) throw new Error(`The seed has no ${side} role`);
  return role.mockSeedForm.srih_roleid as string;
}

/** The id of a seeded role by its name. */
export function seedRoleIdByName(name: string): string {
  const role = seedRowsOf("srih_roles").find((row) => row.mockSeedForm.srih_name === name);
  if (!role) throw new Error(`The seed has no role named ${name}`);
  return role.mockSeedForm.srih_roleid as string;
}

/** A seeded person of the given type, in a scope and sensitivity. */
export function seedPersonId(personType: "external" | "internal", scope = "network", sensitivity = "general"): string {
  const person = seedRowsOf("contacts").find((row) => row.mockSeedForm.srih_persontype === personType && row.scope === scope && row.sensitivity === sensitivity);
  if (!person) throw new Error(`The seed has no ${personType} person in ${scope} at ${sensitivity}`);
  return person.mockSeedForm.contactid as string;
}
