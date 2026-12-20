// F-039 T001 (FR-017): the five doors of f039-bff.openapi.yaml are served by the started system.
// - A door on the not-built list answers 501 with no body; a door that is built (any other status) must be off the list,
//   so the list only shrinks (T036 removes the four Dynamics ids, T048 removes callAppAction).
// - The list names only operations of the contract.
// - With no valid token every operation is 401, built or not.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { F039_CONTRACT, F039_DOORS_NOT_BUILT } from "../support/f039-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface DeclaredDoor { method: string; path: string; name: string }

/** Each operation of the contract with its path filled with sample values. */
function declaredDoors(): DeclaredDoor[] {
  const document = loadContractFile(F039_CONTRACT);
  return operationsOf(document).map(({ method, path, operation }) => {
    const resolved = dereference(F039_CONTRACT, operation) as Json;
    return { method, path: path.replace(/\{actionId\}/, "list-stakeholders").replace(/\{[^}]+\}/g, () => randomUUID()), name: String(resolved.operationId) };
  });
}

async function tokenOfEngager(): Promise<string> {
  const user = seededUsers().find((candidate) => candidate.roles.includes("engager"));
  if (!user) throw new Error("No seeded user holds engager.");
  return system.tokenFor(user.hubUserId);
}

describe("T001 F-039 doors' inventory (FR-017)", () => {
  it("fr_017 the contract is a served contract of F-039 and has five operations", () => {
    expect(SERVED_CONTRACTS.some((contract) => contract.path === F039_CONTRACT && contract.servedBy === "backend" && contract.feature === "F-039")).toBe(true);
    expect(declaredDoors()).toHaveLength(5);
  });

  it("fr_017 the not-built list names only operations of the contract", () => {
    const names = declaredDoors().map((door) => door.name);
    for (const listed of F039_DOORS_NOT_BUILT) expect(names, listed).toContain(listed);
  });

  it("fr_017 a door answers 501 only while it is on the not-built list", async () => {
    const token = await tokenOfEngager();
    const findings: string[] = [];
    for (const door of declaredDoors()) {
      const reply = await callBackend(system, token, door.method, door.path);
      const listed = F039_DOORS_NOT_BUILT.includes(door.name);
      if (reply.status === 501 && !listed) findings.push(`${door.name} -> 501 but not on the not-built list`);
      if (reply.status !== 501 && listed) findings.push(`${door.name} -> ${reply.status}: built, so remove it from the not-built list`);
    }
    expect(findings).toEqual([]);
  }, 120_000);

  it("fr_017 with no valid token every operation is 401", async () => {
    for (const door of declaredDoors()) {
      const reply = await callBackend(system, "not-a-token", door.method, door.path);
      expect(reply.status, door.name).toBe(401);
    }
  });

  it("fr_017 no other method answers on a declared path", async () => {
    const token = await tokenOfEngager();
    for (const door of declaredDoors()) {
      for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
        const reply = await callBackend(system, token, method, door.path);
        expect([404, 405], `${method} ${door.path}`).toContain(reply.status);
      }
    }
  });
});
