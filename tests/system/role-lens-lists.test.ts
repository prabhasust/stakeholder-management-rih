// T014 (TS-06; FR-001, FR-004, FR-006, FR-009, NFR-001; CR-F015-01 B, CR-F015-02 A): the role lens on the removed list (LS-05),
// the proving lists of issues and commitments (LS-06, LS-07) and their keyword search, through the started system.
// - What each user sees for each role choice equals the answer key (RL-ROLES-ON-TYPES, RL-MIXED-TYPE, RL-NO-LINK); the key's
//   own order is not the lists' (items by id against the store's sort), so the sets are compared and the order is checked
//   against the same list read with no lens, with the lens only taking records out.
// - Paging repeats and loses no record at page sizes 1 and 100; a cursor of one lens is 400 with another; a table that is
//   not one of the six types is 400 naming the parameter (`lens` on search).
// - The search with a lens equals the same search with no lens, kept to the key's records, in the same order.
// - The volume case lists every record of the role across pages (the key's 100 and its 101st): nothing is cut by the door.
// A search that stops because F-006 dropped a hit (W2) cannot be made on the records mock, which leaves out what the user may not
// see before it pages; the flag the search reads for it (`droppedAHit`) is tested in tests/security/access-search-logging.test.ts.
// The volume rows (101 records of one role; 1,100 and 5,200 for the 1,000-link and 5,000-link limits) are added to the run at
// test time (`records.addSeedRows`) and taken away again with `records.reset()`: the Local pack holds fewer links than that.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { countEntryRun, entriesFor, expectEntriesRun, resetEntryCount } from "../helpers/role-lens-key";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { rowIdOf } from "../../data/synthetic/hub-records";
import { loadVolumeParameters, makeVolumeRecords, volumeRecordKey } from "../../data/synthetic/role-lens-volume";
import { hubIdOfItem, knowItems, lensOfChoice, type KeyChoice } from "../support/role-lens-ids";
import { hubUsers } from "../support/register-pack";
import { userOfProfile } from "../support/role-lens-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const CASES = ["RL-ROLES-ON-TYPES", "RL-MIXED-TYPE", "RL-NO-LINK"];
const TABLE_OF_SURFACE: Record<string, "issue" | "commitment"> = { "LS-06": "issue", "LS-07": "commitment" };

const queryOf = (lens: KeyChoice) => Object.entries(lens).map(([name, id]) => `&${name}=${id}`).join("");
const token = (user: string) => system.tokenFor(user);

interface Reply { status: number; body: Record<string, unknown>; text: string }
const get = async (user: string, path: string): Promise<Reply> => callBackend(system, await token(user), "GET", path, {}) as unknown as Reply;
const post = async (user: string, path: string, body: unknown): Promise<Reply> => callBackend(system, await token(user), "POST", path, { body }) as unknown as Reply;

interface Paged { ids: string[]; titles: string[]; pages: number; lensCompleteFalse: boolean }

/** Every page of a record list (following the cursor), as ids in the order given. */
async function listAll(user: string, table: string, lens: KeyChoice, pageSize: number): Promise<Paged> {
  const out: Paged = { ids: [], titles: [], pages: 0, lensCompleteFalse: false };
  let cursor: string | undefined;
  do {
    const reply = await get(user, `/api/v1/records/${table}?fields=title&pageSize=${pageSize}${queryOf(lens)}${cursor === undefined ? "" : `&cursor=${cursor}`}`);
    if (reply.status !== 200) throw new Error(`listRecords answered ${reply.status}: ${reply.text}`);
    const records = reply.body.records as Array<{ id: string; fields: { title: string } }>;
    out.ids.push(...records.map((record) => record.id));
    out.titles.push(...records.map((record) => record.fields.title));
    out.lensCompleteFalse ||= reply.body.lensComplete === false;
    out.pages += 1;
    cursor = reply.body.nextCursor as string | undefined;
  } while (cursor !== undefined && out.pages < 1000);
  return out;
}

/** Every page of a keyword search, as ids in the order given. */
async function searchAll(user: string, table: string, keyword: string, lens: KeyChoice | undefined, pageSize: number): Promise<{ ids: string[]; lensCompleteFalse: boolean }> {
  const ids: string[] = [];
  let lensCompleteFalse = false;
  let cursor: string | undefined;
  let pages = 0;
  do {
    const reply = await post(user, `/api/v1/records/${table}/search`, { keyword, fields: ["title"], pageSize, ...(lens === undefined ? {} : { lens }), ...(cursor === undefined ? {} : { cursor }) });
    if (reply.status !== 200) throw new Error(`searchRecords answered ${reply.status}: ${reply.text}`);
    ids.push(...(reply.body.records as Array<{ id: string }>).map((record) => record.id));
    lensCompleteFalse ||= reply.body.lensComplete === false;
    cursor = reply.body.nextCursor as string | undefined;
    pages += 1;
  } while (cursor !== undefined && pages < 1000);
  return { ids, lensCompleteFalse };
}

/** Every page of the removed list, as ids in the order given. */
async function removedAll(user: string, removal: string, lens: KeyChoice, pageSize: number): Promise<string[]> {
  const ids: string[] = [];
  let cursor: string | undefined;
  do {
    const reply = await get(user, `/api/v1/interactions/removed?removal=${removal}&pageSize=${pageSize}${queryOf(lens)}${cursor === undefined ? "" : `&cursor=${cursor}`}`);
    if (reply.status !== 200) throw new Error(`listRemovedInteractions answered ${reply.status}: ${reply.text}`);
    ids.push(...(reply.body.items as Array<{ id: string }>).map((item) => item.id));
    cursor = reply.body.nextCursor as string | undefined;
  } while (cursor !== undefined && ids.length < 5000);
  return ids;
}

describe("TS-06 the proving lists with a lens give the key's records (FR-004, FR-009)", () => {
  it("fr_004 each user, list and role choice of the key lists the key's records, and in the list's own order", async () => {
    resetEntryCount();
    const unlensed = new Map<string, Paged>();
    for (const entry of entriesFor(CASES)) {
      countEntryRun();
      const user = userOfProfile(entry.user);
      for (const surface of (entry.surfaces ?? []).filter((one) => TABLE_OF_SURFACE[one.surface] !== undefined)) {
        const table = TABLE_OF_SURFACE[surface.surface];
        const lens = lensOfChoice(surface.choice);
        const label = `${entry.caseKey} ${entry.user} ${surface.surface} ${JSON.stringify(surface.choice)}`;
        const shown = await listAll(user, table, lens, 25);
        const expected = surface.listed.map(hubIdOfItem);
        expect([...shown.ids].sort(), label).toEqual([...expected].sort());
        expect(new Set(shown.ids).size, `${label} repeats no record`).toBe(shown.ids.length);
        expect(shown.lensCompleteFalse, `${label} is complete`).toBe(false);
        // The lens only takes records out: what is left is in the order the same list has with no lens.
        const key = `${user}|${table}`;
        if (!unlensed.has(key)) unlensed.set(key, await listAll(user, table, {}, 100));
        expect(shown.ids, `${label} order`).toEqual(unlensed.get(key)!.ids.filter((id) => expected.includes(id)));
        for (const hidden of surface.mustNotAppear) expect(shown.ids, `${label} must not show ${hidden}`).not.toContain(hubIdOfItem(hidden));
      }
    }
    expectEntriesRun(CASES);
  }, 600_000);

  it("fr_004 page sizes 1 and 100 repeat and lose no record", async () => {
    const entry = entriesFor(["RL-ROLES-ON-TYPES"]).find((one) => (one.surfaces ?? []).some((surface) => surface.surface === "LS-07" && surface.choice.externalRole !== undefined && surface.listed.length > 1))!;
    const surface = entry.surfaces!.find((one) => one.surface === "LS-07" && one.choice.externalRole !== undefined && one.listed.length > 1)!;
    const user = userOfProfile(entry.user);
    const lens = lensOfChoice(surface.choice);
    const one = await listAll(user, "commitment", lens, 1);
    const hundred = await listAll(user, "commitment", lens, 100);
    expect(one.pages).toBe(surface.listed.length);
    expect(one.ids).toEqual(hundred.ids);
  });

  it("fr_009 'All contexts' (no role sent) gives the list with no lens", async () => {
    const user = userOfProfile("network-cleared");
    const without = await listAll(user, "issue", {}, 100);
    expect(without.ids.length).toBeGreaterThan(0);
    expect(without.lensCompleteFalse).toBe(false);
  });
});

describe("TS-06 the removed list with a lens (LS-05)", () => {
  it("fr_004 each removal kind and role choice lists the key's removed interactions", async () => {
    resetEntryCount();
    for (const entry of entriesFor(["RL-ROLES-ON-TYPES"]).filter((one) => (one.surfaces ?? []).some((surface) => surface.surface === "LS-05"))) {
      countEntryRun();
      const user = userOfProfile(entry.user);
      for (const surface of entry.surfaces!.filter((one) => one.surface === "LS-05")) {
        const shown = await removedAll(user, surface.removal!, lensOfChoice(surface.choice), 1);
        expect(shown.sort(), `${entry.user} ${surface.removal} ${JSON.stringify(surface.choice)}`).toEqual(surface.listed.map(hubIdOfItem).sort());
      }
    }
    expect(countEntryRunCheck()).toBeGreaterThan(0);
  }, 60_000); // one call for each entry and choice of the key: more than the 5-second default
});

const countEntryRunCheck = () => entriesFor(["RL-ROLES-ON-TYPES"]).filter((one) => (one.surfaces ?? []).some((surface) => surface.surface === "LS-05")).length;

describe("TS-06 the keyword search with a lens (FR-004)", () => {
  it("fr_004 a lens search equals the same search with no lens, kept to the key's records, in the same order", async () => {
    const entry = entriesFor(["RL-ROLES-ON-TYPES"]).find((one) => one.user === "network-cleared")!;
    const user = userOfProfile(entry.user);
    for (const surface of entry.surfaces!.filter((one) => TABLE_OF_SURFACE[one.surface] !== undefined && one.choice.externalRole !== undefined)) {
      const table = TABLE_OF_SURFACE[surface.surface];
      const keyword = "record";
      const everything = await searchAll(user, table, keyword, undefined, 100);
      const kept = new Set(surface.listed.map(hubIdOfItem));
      const withLens = await searchAll(user, table, keyword, lensOfChoice(surface.choice), 100);
      expect(everything.ids.length, `${surface.surface} the keyword finds records`).toBeGreaterThan(0);
      expect(withLens.ids, `${surface.surface} ${JSON.stringify(surface.choice)}`).toEqual(everything.ids.filter((id) => kept.has(id)));
      // The same search a page at a time repeats and loses nothing.
      expect((await searchAll(user, table, keyword, lensOfChoice(surface.choice), 1)).ids).toEqual(withLens.ids);
    }
  }, 120_000);
});

/** Adds the volume records (one person, `count` issues each linked to that person as Regulator) to the run, as pack rows. */
function addVolume(count?: number) {
  const parameters = loadVolumeParameters();
  const volume = makeVolumeRecords(hubUsers(), count === undefined ? parameters : { ...parameters, records: { ...parameters.records, count } });
  system.records.addSeedRows(volume.items.map((item) => item.mockSeedForm));
  return volume;
}

describe("TS-06 the volume case: no record the role holds is cut by the door (NFR-001)", () => {
  it("fr_004 every record the key lists for the volume role is listed once, and the list holds the plan's count", async () => {
    resetEntryCount();
    const volume = addVolume();
    try {
      knowItems(volume.records.map((record, index) => ({ itemId: volumeRecordKey(index), mockSeedForm: record.mockSeedForm })));
      for (const entry of entriesFor(["RL-VOLUME-RECORDS"])) {
        countEntryRun();
        const user = userOfProfile(entry.user);
        const surface = entry.surfaces![0];
        const shown = await listAll(user, TABLE_OF_SURFACE[surface.surface], lensOfChoice(surface.choice), 100);
        for (const id of surface.listed.map(hubIdOfItem)) expect(shown.ids).toContain(id);
        expect(new Set(shown.ids).size).toBe(shown.ids.length);
        // The key's one record held back is the linked list's 101st (CR-F015-02 B): a proving list has no 100-record cut.
        // The list also holds the pack's own issues with that role, which RL-ROLES-ON-TYPES gives for the same user and choice.
        const packOwn = entriesFor(["RL-ROLES-ON-TYPES"]).find((one) => one.user === entry.user)!.surfaces!
          .find((one) => one.surface === surface.surface && JSON.stringify(one.choice) === JSON.stringify(surface.choice))!.listed.map(hubIdOfItem);
        const volumeAll = [...surface.listed, ...surface.mustNotAppear].map(hubIdOfItem);
        expect([...shown.ids].sort()).toEqual([...volumeAll, ...packOwn].sort());
        expect(shown.lensCompleteFalse).toBe(false);
      }
      expectEntriesRun(["RL-VOLUME-RECORDS"]);
    } finally {
      system.records.reset();
    }
  }, 120_000);

  it("fr_004 a role held by more than 1,000 links is counted in full: every record is listed once and the list says it is complete", async () => {
    const volume = addVolume(1_100);
    try {
      const regulator = lensOfChoice({ externalRole: "Regulator" });
      const shown = await listAll(userOfProfile("network-cleared"), "issue", regulator, 100);
      const volumeIds = new Set(volume.records.map((record) => String(rowIdOfRecord(record)).toLowerCase()));
      expect(shown.ids.filter((id) => volumeIds.has(id))).toHaveLength(1_100);
      expect(new Set(shown.ids).size).toBe(shown.ids.length);
      expect(shown.lensCompleteFalse).toBe(false);
    } finally {
      system.records.reset();
    }
  }, 300_000);

  it("fr_004 at the 5,000 ceiling the page says the list may be short (lensComplete false, W2)", async () => {
    addVolume(5_200);
    try {
      const regulator = lensOfChoice({ externalRole: "Regulator" });
      const reply = await get(userOfProfile("network-cleared"), `/api/v1/records/issue?fields=title&pageSize=100${queryOf(regulator)}`);
      expect(reply.status).toBe(200);
      expect((reply.body.records as unknown[]).length).toBe(100);
      expect(reply.body.lensComplete).toBe(false);
    } finally {
      system.records.reset();
    }
  }, 300_000);
});

const rowIdOfRecord = (record: { mockSeedForm: Record<string, unknown> }) => rowIdOf(record.mockSeedForm);

describe("TS-06 cursors and inputs (FR-001)", () => {
  const user = () => userOfProfile("network-cleared");

  it("fr_004 a cursor made with one lens is 400 naming cursor with another lens, or none", async () => {
    const owner = lensOfChoice({ externalRole: "Owner" });
    const regulator = lensOfChoice({ externalRole: "Regulator" });
    const first = await get(user(), `/api/v1/records/commitment?fields=title&pageSize=1${queryOf(owner)}`);
    expect(first.status).toBe(200);
    const cursor = first.body.nextCursor as string;
    expect(cursor, "more than one commitment holds Owner").toBeTruthy();
    for (const other of [regulator, {}]) {
      const reply = await get(user(), `/api/v1/records/commitment?fields=title&pageSize=1${queryOf(other)}&cursor=${cursor}`);
      expect(reply.status, JSON.stringify(other)).toBe(400);
      expect(reply.body.field).toBe("cursor");
    }
    expect((await get(user(), `/api/v1/records/commitment?fields=title&pageSize=1${queryOf(owner)}&cursor=${cursor}`)).status).toBe(200);
  });

  it("fr_001 a table that is not one of the six types is 400 naming the lens parameter, on a list and on a search", async () => {
    const owner = lensOfChoice({ externalRole: "Owner" });
    const list = await get(user(), `/api/v1/records/person?fields=fullName${queryOf(owner)}`);
    expect(list.status).toBe(400);
    expect(list.body.field).toBe("externalRole");
    const search = await post(user(), "/api/v1/records/person/search", { keyword: "a", fields: ["fullName"], lens: owner });
    expect(search.status).toBe(400);
    expect(search.body.field).toBe("lens");
  });

  it("fr_001 a role of the wrong side and an id that is no role are 400 naming the parameter", async () => {
    const owner = lensOfChoice({ externalRole: "Owner" }).externalRole!;
    const wrongSide = await get(user(), `/api/v1/records/issue?fields=title&internalRole=${owner}`);
    expect([wrongSide.status, wrongSide.body.field]).toEqual([400, "internalRole"]);
    const noRole = await get(user(), "/api/v1/records/issue?fields=title&externalRole=7b1e0f0e-0000-4000-8000-000000000000");
    expect([noRole.status, noRole.body.field]).toEqual([400, "externalRole"]);
    const searchWrong = await post(user(), "/api/v1/records/issue/search", { keyword: "a", fields: ["title"], lens: { internalRole: owner } });
    expect([searchWrong.status, searchWrong.body.field]).toEqual([400, "lens.internalRole"]);
  });

  it("fr_004 the lens list is one read in the access log, whatever the number of pages the store gave", async () => {
    const before = system.records.accessLogRows().length;
    const reply = await get(user(), `/api/v1/records/issue?fields=title&pageSize=100${queryOf(lensOfChoice({ externalRole: "Owner" }))}`);
    expect(reply.status).toBe(200);
    expect(system.records.accessLogRows().length - before).toBe(1);
  });
});
