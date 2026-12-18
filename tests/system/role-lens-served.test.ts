// T038 (TS-23; FR-016, FR-017, NFR-INT-09, SIM-MCK-15, SC-009): every new and every changed door of F-015 is served when the system is
// started in simulated mode, and the route inventory shows no new route that creates a link.
//   - The role lens contract holds exactly the three new doors, and the served-contract check lists it as served by the backend.
//   - Through `startSystem()` each new door answers 200 (never 501 `not_built`, nor 503 with no fault set), and so does each changed read
//     door when asked with a role chosen. The two changed write doors are reached too (their own tests make their writes).
//   - No write under the interactions, the register or the role lens is named for a link or a suggestion, and the web routes name
//     no page that is: an interaction's link is made only by saving or confirming the interaction.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { appRoutes } from "../../scripts/list-routes";
import { callBackend } from "../helpers/record-doors";
import { loadContractFile, operationsOf } from "../helpers/openapi-refs";
import { roleLensKey } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors } from "../support/interaction-doors";
import { interactionWrites, versionSeenBy } from "../support/interaction-writes";
import { hubIdOfItem, hubIdOfRole } from "../support/role-lens-ids";
import { getChoices, listLinkedRecords, userOfProfile } from "../support/role-lens-doors";
import { changeAiSettings, interactionIdOfCase } from "../support/role-lens-drafts";
import { sweepProfilePath } from "../support/register-doors";

const CONTRACT = "specs/015-role-lens/contracts/role-lens-bff.openapi.yaml";
const NEW_DOORS = ["getRoleLensChoices", "listLinkedRecords", "listRoleSuggestions"];

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const declared = () => operationsOf(loadContractFile(CONTRACT));
const entry = () => roleLensKey().entries.find((one) => one.caseKey === "RL-TWO-ROLES-MEETING")!;
const person = () => hubIdOfItem(entry().surfaces![0].subject!);
const OWNER = () => hubIdOfRole("Owner");

describe("TS-23 the role lens doors are served (FR-016, FR-017)", () => {
  it("fr_016 the contract holds exactly the three new doors, all reads", () => {
    expect(declared().map(({ operation }) => String(operation.operationId)).sort()).toEqual([...NEW_DOORS].sort());
    for (const { method, path } of declared()) expect(method, path).toBe("GET");
  });

  it("sim_mck_15 the served-contract check lists the role lens contract, served by the backend", () => {
    expect(SERVED_CONTRACTS).toEqual(expect.arrayContaining([expect.objectContaining({ path: CONTRACT, servedBy: "backend", feature: "F-015" })]));
  });

  it("fr_016 each new door answers 200 as a seeded user, never 501 or 503", async () => {
    const reader = userOfProfile(entry().user);
    const owner = userOfProfile("network-cleared-2");
    await changeAiSettings(system, { peopleMode: "suggest", rolesMode: "suggest", aiSwitch: "on" });
    const replies = [
      ["getRoleLensChoices", await getChoices(system, reader)],
      ["listLinkedRecords", await listLinkedRecords(system, reader, "people", person(), { externalRole: OWNER() })],
      ["listRoleSuggestions", await callBackend(system, await system.tokenFor(owner), "GET", `/api/v1/interactions/${interactionIdOfCase("RL-CAPTURE-ACTIONS")}/role-suggestions`, {})],
    ] as const;
    expect(replies).toHaveLength(NEW_DOORS.length);
    for (const [name, reply] of replies) expect(reply.status, `${name}: ${reply.text}`).toBe(200);
  });

  it("fr_017 each changed read door answers 200 with a role chosen: getTimeline, listRemovedInteractions, listRecords, searchRecords", async () => {
    const token = await system.tokenFor(userOfProfile(entry().user));
    const lens = `externalRole=${OWNER()}`;
    const replies = [
      ["getTimeline", await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: person(), lens: { externalRole: OWNER() } })],
      ["listRemovedInteractions", await interactionWrites.listRemoved(system, await system.tokenFor(userOfProfile("se-lead")), `removal=soft-deleted&${lens}`)],
      ["listRecords", await callBackend(system, token, "GET", `/api/v1/records/issue?fields=title&${lens}`, {})],
      ["searchRecords", await callBackend(system, token, "POST", "/api/v1/records/issue/search", { body: { keyword: "a", fields: ["title"], lens: { externalRole: OWNER() } } })],
    ] as const;
    expect(replies).toHaveLength(4);
    for (const [name, reply] of replies) expect(reply.status, `${name}: ${reply.text}`).toBe(200);
  });

  it("fr_017 the changed write doors are reached: updateInteraction and confirmInteraction answer something other than 501 or 503", async () => {
    const owner = userOfProfile("network-cleared-2");
    const id = interactionIdOfCase("RL-CAPTURE-ACTIONS");
    const update = await interactionWrites.update(system, await system.tokenFor(owner), id, { subject: "Served check" }, { version: await versionSeenBy(system, owner, id) });
    expect([update.status, update.text]).toEqual([200, expect.any(String)]);
    // A draft with a suggestion not yet decided is refused by the confirm rule (400), which is the door answering.
    const confirm = await interactionWrites.confirm(system, await system.tokenFor(owner), id, { version: await versionSeenBy(system, owner, id) });
    expect([400, 200], confirm.text).toContain(confirm.status);
  });
});

describe("TS-23 no new route creates a link (FR-017)", () => {
  const CREATES_LINKS = /link|role-suggest|suggestion/i;

  it("fr_017 among the served contracts only F-016's two interaction writes change links, and no write is named for links or suggestions", () => {
    const writes = SERVED_CONTRACTS.filter((contract) => contract.servedBy === "backend").flatMap((contract) =>
      operationsOf(loadContractFile(contract.path)).filter(({ method }) => method !== "GET").map(({ method, path, operation }) => ({ contract: contract.path, method, path, id: String(operation.operationId) })));
    // The count says the inventory was read: a served set with no writes would pass the check below for nothing.
    expect(writes.length).toBeGreaterThan(20);
    // Other features end the links of their own records (a risk's or a commitment's person link); an interaction's links, and its
    // suggestions, are changed only by saving it, so no write under the interactions or the register is named for them.
    const named = writes.filter((write) => CREATES_LINKS.test(write.path) && /^\/api\/v1\/(interactions|register|role-lens)\b/.test(write.path));
    expect(named, `writes named for links or suggestions: ${JSON.stringify(named)}`).toEqual([]);
  });

  it("fr_017 the web routes name no page that creates a link or decides a suggestion on its own", () => {
    const routes = appRoutes().map((route) => route.path);
    expect(routes.length).toBeGreaterThan(20);
    expect(routes.filter((path) => CREATES_LINKS.test(path)), "routes").toEqual([]);
  });
});
