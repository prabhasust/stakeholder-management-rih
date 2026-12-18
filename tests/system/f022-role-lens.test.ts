// F-022, pr feedback 5 ruling 3 (F-015 FR-005, FR-009, CR-F015-02 A): the four list doors take F-015's role lens exactly as F-015 defines it:
// `internalRole` and `externalRole` on the list query, `lens` in the search body, applied before the page is cut. F-022's own filters
// (`stakeholderRole`, `clientRole`) keep their names and work beside it. Expected values come from the plan's layout (which link holds
// which role) and the answer key's reading of who may open a person, never from the hub's code.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { allPages, callIssue, issueDoors, keyEntries, mayOpenPerson, messageLayout, startIssueSystem, type IssueSystem } from "../support/issue-doors";
import { callPosition, positionDoors } from "../support/position-doors";
import { seedRowsOf } from "../support/register-store-harness";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const sideOf = (roleId: string) => String(seedRowsOf("srih_roles").find((row) => row.mockSeedForm.srih_roleid === roleId)?.mockSeedForm.srih_side);
const lensParameter = (roleId: string) => (sideOf(roleId) === "client" ? "internalRole" : "externalRole");
/** The user the plan's lists are read as: the one with most issues in the key's lists. */
const user = (): string => keyEntries("issue-list").sort((first, second) => second.expectedIds!.length - first.expectedIds!.length)[0].seededUser;
/** One role held on plan issues and on plan positions, so each door has something to keep and something to drop. */
const role = (): string => {
  const held = (links: Array<{ roleId: string }>) => new Set(links.map((link) => link.roleId));
  const onIssues = held(messageLayout().issues.flatMap((issue) => issue.links));
  const onPositions = held(messageLayout().positions.flatMap((position) => position.links));
  const both = [...onIssues].find((id) => onPositions.has(id) && sideOf(id) === "stakeholder");
  if (both === undefined) throw new Error("No stakeholder role is held on both an issue and a position of the plan.");
  return both;
};
const ids = (items: Array<{ id: string }>) => items.map((item) => item.id).sort();
const planIssues = () => new Set(messageLayout().issues.map((issue) => issue.id));
const planPositions = () => new Set(messageLayout().positions.map((position) => position.id));

describe("the role lens on listIssues and searchIssues", () => {
  it("fr_005 a chosen role keeps exactly the issues a link the user may open gives it to; F-022's own role filter is untouched", async () => {
    const who = user();
    const roleId = role();
    const everything = await allPages(() => issueDoors.list(system, who, { pageSize: "50" }), (cursor) => issueDoors.list(system, who, { pageSize: "50", cursor }));
    const expected = ids(everything.filter((card: { id: string }) => planIssues().has(card.id) && messageLayout().issues.some((issue) =>
      issue.id === card.id && issue.links.some((link) => link.roleId === roleId && mayOpenPerson(who, link.personId)))));
    expect(expected.length, "the role must hold on some issue the user may open").toBeGreaterThan(0);
    expect(expected.length).toBeLessThan(everything.filter((card: { id: string }) => planIssues().has(card.id)).length);

    const lensed = await allPages(() => issueDoors.list(system, who, { [lensParameter(roleId)]: roleId, pageSize: "50" }), (cursor) => issueDoors.list(system, who, { [lensParameter(roleId)]: roleId, pageSize: "50", cursor }));
    expect(ids(lensed.filter((card: { id: string }) => planIssues().has(card.id)))).toEqual(expected);
    // F-022's own filter and the lens agree on the same role, and the two names are different parameters.
    const own = await allPages(() => issueDoors.list(system, who, { stakeholderRole: roleId, pageSize: "50" }), (cursor) => issueDoors.list(system, who, { stakeholderRole: roleId, pageSize: "50", cursor }));
    expect(ids(own.filter((card: { id: string }) => planIssues().has(card.id)))).toEqual(expected);
  }, 300_000);

  it("fr_009 search takes `lens` in the body and keeps the same issues; a wrong-side role or a bad lens is 400 naming the field", async () => {
    const who = user();
    const roleId = role();
    const search = (lens: unknown) => callIssue(system, who, "POST", "/api/v1/issues/search", { body: { keyword: "of", lens }, key: null });
    const searchAll = (lens: unknown) => allPages(
      () => search(lens), (cursor) => callIssue(system, who, "POST", "/api/v1/issues/search", { body: { keyword: "of", lens, cursor }, key: null }),
    );
    const unfiltered = await searchAll(undefined);
    const keptIds = ids(await searchAll({ [lensParameter(roleId)]: roleId }));
    // Every issue the lens keeps was in the search without it, and each plan issue among them holds the role on a link.
    expect(keptIds.length).toBeGreaterThan(0);
    expect(keptIds.every((id) => ids(unfiltered).includes(id))).toBe(true);
    for (const id of keptIds.filter((candidate) => planIssues().has(candidate))) {
      expect(messageLayout().issues.find((issue) => issue.id === id)!.links.some((link) => link.roleId === roleId)).toBe(true);
    }

    const wrongSide = sideOf(roleId) === "client" ? "externalRole" : "internalRole";
    const mismatch = await search({ [wrongSide]: roleId });
    expect(mismatch.status).toBe(400);
    expect(mismatch.body.field).toBe(`lens.${wrongSide}`);
    const listMismatch = await issueDoors.list(system, who, { [wrongSide]: roleId });
    expect(listMismatch.status).toBe(400);
    expect(listMismatch.body.field).toBe(wrongSide);
    const notARole = await issueDoors.list(system, who, { externalRole: "00000000-0000-4000-8000-00000000dead" });
    expect(notARole.status).toBe(400);
    expect(notARole.body.field).toBe("externalRole");
    const notAnObject = await search("everyone");
    expect(notAnObject.status).toBe(400);
    expect(notAnObject.body.field).toBe("lens");
  }, 300_000);

  it("fr_009 a cursor made with one lens is refused with another", async () => {
    const who = user();
    const roleId = role();
    const first = await issueDoors.list(system, who, { [lensParameter(roleId)]: roleId, pageSize: "1" });
    expect(first.status).toBe(200);
    if (first.body.nextCursor === undefined) return;
    const other = await issueDoors.list(system, who, { pageSize: "1", cursor: first.body.nextCursor });
    expect(other.status).toBe(400);
    expect(other.body.field).toBe("cursor");
  }, 120_000);
});

describe("the role lens on listPositions and searchPositions", () => {
  it("fr_011 a chosen role keeps exactly the positions a link the user may open gives it to", async () => {
    const who = user();
    const roleId = role();
    const read = (query: Record<string, string | undefined>) => allPages(() => positionDoors.list(system, who, { ...query, pageSize: "50" }), (cursor) => positionDoors.list(system, who, { ...query, pageSize: "50", cursor }));
    const everything = (await read({})).filter((card: { id: string }) => planPositions().has(card.id));
    const expected = ids(everything.filter((card: { id: string }) => messageLayout().positions.some((position) =>
      position.id === card.id && position.links.some((link) => link.roleId === roleId && mayOpenPerson(who, link.personId)))));
    expect(expected.length, "the role must hold on some position the user may open").toBeGreaterThan(0);
    expect(expected.length).toBeLessThan(everything.length);
    const lensed = (await read({ [lensParameter(roleId)]: roleId })).filter((card: { id: string }) => planPositions().has(card.id));
    expect(ids(lensed)).toEqual(expected);
    const own = (await read({ stakeholderRole: roleId })).filter((card: { id: string }) => planPositions().has(card.id));
    expect(ids(own)).toEqual(expected);
  }, 300_000);

  it("fr_011 search takes `lens` in the body; a wrong-side role or a bad lens is 400 naming the field", async () => {
    const who = user();
    const roleId = role();
    const search = (lens: unknown) => callPosition(system, who, "POST", "/api/v1/positions/search", { body: { keyword: "of", lens }, key: null });
    const kept = await search({ [lensParameter(roleId)]: roleId });
    expect(kept.status).toBe(200);
    for (const id of ids(kept.body.items).filter((candidate) => planPositions().has(candidate))) {
      expect(messageLayout().positions.find((position) => position.id === id)!.links.some((link) => link.roleId === roleId)).toBe(true);
    }
    const wrongSide = sideOf(roleId) === "client" ? "externalRole" : "internalRole";
    const mismatch = await search({ [wrongSide]: roleId });
    expect(mismatch.status).toBe(400);
    expect(mismatch.body.field).toBe(`lens.${wrongSide}`);
    const listMismatch = await positionDoors.list(system, who, { [wrongSide]: roleId });
    expect(listMismatch.status).toBe(400);
    expect(listMismatch.body.field).toBe(wrongSide);
    const unknownName = await search({ somebody: roleId });
    expect(unknownName.status).toBe(400);
    expect(unknownName.body.field).toBe("lens");
  }, 300_000);
});
