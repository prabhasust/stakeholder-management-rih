// F-034 T018 (T-ACTR-03; FR-009 to FR-028, NFR-SEC-A03): every reply of an F-034 door on the started system fits its
// schema in `admin-bff.openapi.yaml` exactly, undeclared properties refused. Written before the doors exist (T028,
// T031, T034), so it fails first. Synthetic data only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, usersWithRole } from "../support/admin-doors";

const contract = loadOpenApiContract("specs/034-administration/contracts/admin-bff.openapi.yaml");

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-ACTR-03 live replies match the contract", () => {
  it("fr_009 the settings list and every setting in it fit their schemas", async () => {
    const token = await system.tokenFor(usersWithRole("hub_administrator")[0]);
    const reply = await adminDoors.listAdminSettings(system, token);
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect(contract.validate("AdminSettingsList", reply.body)).toEqual([]);
  });

  it("fr_011 a changed setting fits SettingView", async () => {
    const token = await system.tokenFor(usersWithRole("hub_administrator")[0]);
    const current = (await adminDoors.listAdminSettings(system, token)).body.settings.find((setting: { key: string }) => setting.key === "stale.days");
    const reply = await adminDoors.changeAdminSetting(system, token, "stale.days", "68", { version: current.version });
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect(contract.validate("SettingView", reply.body)).toEqual([]);
  });

  it("fr_011 a setting read by any role fits SettingValueView", async () => {
    const reply = await adminDoors.readSetting(system, await system.tokenFor(usersWithRole("engager")[0]), "stale.days");
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect(contract.validate("SettingValueView", reply.body)).toEqual([]);
  });

  it("fr_019 the usage report fits UsageReport", async () => {
    const reply = await adminDoors.readUsageReport(system, await system.tokenFor(usersWithRole("hub_administrator")[0]));
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect(contract.validate("UsageReport", reply.body)).toEqual([]);
  });

  it("fr_023 the success measures fit SuccessMeasures", async () => {
    const reply = await adminDoors.readSuccessMeasures(system, await system.tokenFor(usersWithRole("hub_administrator")[0]));
    expect(reply.status, reply.text.slice(0, 200)).toBe(200);
    expect(contract.validate("SuccessMeasures", reply.body)).toEqual([]);
  });
});
