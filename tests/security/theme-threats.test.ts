// F-051 T036 (TS-20; threat-model.md T-51-01, -02, -04, -07, -11, -14): what the theme work must never do. The count
// read counts only what the user's own list shows and leaves the same trace; a refused Home card says nothing; trust
// facts come only from a read; no package, markup injection or answer key enters the app. The SIMULATED DATA tag
// (T-51-10) is checked in a browser on every screen by tests/e2e/design-theme-checks.spec.ts.
import { readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadHomeRow, type HomeCardItem } from "../../apps/web/src/shared/records/home-card-registry";
import { RecordsProblem, type TrustFacts } from "../../apps/web/src/shared/records/records-client";
import { familiesUser, loadFamiliesPlan, type FamiliesProfileKey } from "../../data/synthetic/families-items";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { buildWebApp, readBuiltFiles } from "../helpers/web-build";
import { registerDoors } from "../support/register-doors";

const COUNT_DOOR = "/api/v1/register/summary/by-organisation-type";
const plan = loadFamiliesPlan();
const users = (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const tokenOf = (profile: FamiliesProfileKey) => system.tokenFor(familiesUser(plan, profile, users).hubUserId);

/** How many records of one kind the user's own list shows, page by page. */
async function listedCount(token: string, kind: "person" | "organisation"): Promise<number> {
  let count = 0;
  let cursor: string | undefined;
  do {
    const reply = await callBackend(system, token, "GET", `/api/v1/register/stakeholders?kind=${kind}&pageSize=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    expect(reply.status, reply.text).toBe(200);
    const page = reply.body as { cards: unknown[]; nextCursor?: string };
    count += page.cards.length;
    cursor = page.nextCursor;
  } while (cursor);
  return count;
}

describe("T-51-01 the count read counts only what the user's own list shows", () => {
  it.each<FamiliesProfileKey>(["se-lead", "engager-network", "engager-retail", "executive"])("for %s", async (profile) => {
    const token = await tokenOf(profile);
    const reply = await callBackend(system, token, "GET", COUNT_DOOR);
    expect(reply.status, reply.text).toBe(200);
    const body = reply.body as { stakeholders: { total: number }; organisations: { total: number } };
    expect(body.stakeholders.total).toBe(await listedCount(token, "person"));
    expect(body.organisations.total).toBe(await listedCount(token, "organisation"));
  }, 60_000);
});

describe("T-51-07 the count read leaves the list door's trace, or gives no count", () => {
  // CR-F025-09 (F-025 FR-008): a read that shows relationship status writes ONE summary entry (field names and a count, no value)
  // in place of the per-table entries. The list writes it for the cards it shows; the count door writes the same entry for the
  // cards it counts. So the trace compared is that entry: its action, outcome, table and field names, never a value.
  const traceOf = (requestId: string) => system.records.accessLogRows()
    .filter((row) => row.srih_requestid === requestId)
    .map((row) => `${row.srih_action} ${row.srih_outcome} ${row.srih_recordtable} ${row.srih_fieldnames}`);

  it("writes the same entry, with no value, and answers log_unavailable when it cannot", async () => {
    const token = await tokenOf(plan.accessLogProfile);
    const listed = await registerDoors.listStakeholders(system, token, { pageSize: 100 });
    const counted = await callBackend(system, token, "GET", COUNT_DOOR);
    expect(traceOf(listed.requestId).length, "the list writes its one entry").toBe(1);
    expect(traceOf(counted.requestId), "the count door writes the same one entry").toEqual(traceOf(listed.requestId));
    const entry = system.records.accessLogRows().find((row) => row.srih_requestid === counted.requestId)!;
    const body = counted.body as { stakeholders: { total: number }; organisations: { total: number } };
    expect(Number(entry.srih_recordcount), "it counts the cards it counted").toBe(body.stakeholders.total + body.organisations.total);
    // No value: the entry holds the field name and a count; none of the relationship statuses a card could show.
    expect(JSON.stringify(entry)).not.toMatch(/\b(strong|steady|cooling|at-risk|not-assessed)\b/);
    system.records.setAccessLogWritable(false);
    try {
      const refused = await callBackend(system, token, "GET", COUNT_DOOR);
      expect(refused.body.type).toBe("urn:srih:problem:log_unavailable");
      expect(refused.body.stakeholders).toBeUndefined();
    } finally {
      system.records.setAccessLogWritable(true);
    }
  }, 60_000);
});

const trust: TrustFacts = { whoCanSee: "Your team", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };
const refusing = (kind: "not_allowed" | "not_found") => ({ load: async (): Promise<HomeCardItem[]> => { throw new RecordsProblem(kind); } });

describe("T-51-02 a refused Home card says nothing", () => {
  it("gives the same row for 403, for 404 and for no card at all", async () => {
    const nothing = await loadHomeRow([]);
    expect(await loadHomeRow([refusing("not_allowed")])).toEqual(nothing);
    expect(await loadHomeRow([refusing("not_found")])).toEqual(nothing);
  });
});

describe("T-51-04 trust facts come with each item of a read, never from the registration", () => {
  it("drops an item without them, whatever the registering card carries", async () => {
    const withoutTrust = { title: "Send the pack", href: "/stakeholders" } as HomeCardItem;
    const card = { trust, load: async () => [withoutTrust, { title: "Kept", href: "/stakeholders", trust }] };
    expect((await loadHomeRow([card])).items.map((item) => item.title)).toEqual(["Kept"]);
  });
});

function filesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

const injectsMarkup = (source: string) => source.includes("dangerouslySetInnerHTML");
const holdsAnswerKey = (text: string) => /FAM-HOME-|FAM-ORGTYPE-|families-answer-key/.test(text);
const THEME_PACKAGE = /font|icon|chart|d3|mui|material|bootstrap|tailwind|styled|emotion|chakra|fluentui/i;
const themePackagesIn = (manifest: { dependencies?: object; devDependencies?: object }) =>
  Object.keys({ ...manifest.dependencies, ...manifest.devDependencies }).filter((name) => THEME_PACKAGE.test(name));

describe("scans, each shown to find a planted example", () => {
  it("finds no markup injection in the web app", () => {
    expect(injectsMarkup('<p dangerouslySetInnerHTML={{ __html: title }} />')).toBe(true);
    const sources = filesUnder("apps/web/src").filter((path) => /\.tsx?$/.test(path) && !/\.test\./.test(path));
    expect(sources.filter((path) => injectsMarkup(readFileSync(path, "utf8")))).toEqual([]);
  });

  it("finds no font, icon, chart or UI package (T-51-14)", () => {
    expect(themePackagesIn({ dependencies: { "some-icons": "1.0.0" } })).toEqual(["some-icons"]);
    expect(themePackagesIn(JSON.parse(readFileSync("package.json", "utf8")))).toEqual([]);
  });

  it("finds the answer key in neither the built app nor a mock's seed (T-51-11)", async () => {
    expect(holdsAnswerKey('{"caseId":"FAM-ORGTYPE-1"}')).toBe(true);
    const seeds = filesUnder("data/synthetic/seeds");
    expect(seeds.filter((path) => holdsAnswerKey(readFileSync(path, "utf8")))).toEqual([]);
    const folder = await buildWebApp();
    try {
      expect(readBuiltFiles(folder).filter((file) => holdsAnswerKey(file.text)).map((file) => file.path)).toEqual([]);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }, 120_000);
});
