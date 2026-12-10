// F-033 T026 (TS-34 routes and rules, TS-15 access part; FR-044, FR-045, SIM-MCK-04, SIM-MCK-05, SIM-MCK-16,
// SIM-M365-01, SIM-M365-02, SIM-M365-04, US6-s2, US6-s3, US6-s8, US6-s12, SC-006): the notes mock answers the five
// read routes of onenote-graph.openapi.yaml with the contract's field names, pages, error body and rules ON-01 to
// ON-06, and gives each of the five fault modes its stated reply.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { createOnenoteNotesMock, type OnenoteNotesMock } from "../../mocks/onenote-notes/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { untilTimerSet } from "../support/graph-mock-timers";
import { callMock } from "../support/outlook-mock-client";
import { readJson, type OutlookSeed, type SeedRecord } from "../support/outlook-seed-files";

const contract = loadOpenApiContract("specs/033-migration-import-and-knowledge/contracts/onenote-graph.openapi.yaml");
const anchor = new Date(`${readJson<{ calendarAnchorT: string }>("data/synthetic/generated/pack.json").calendarAnchorT}T00:00:00Z`);
const seed = readJson<OutlookSeed>("data/synthetic/seeds/sys-005.json");
const pageRecords = seed.records.filter((record) => !record.itemId.startsWith("FAULT-"));

const NOTEBOOK_SELECT = "id,displayName,userRole,lastModifiedDateTime";
const PAGE_SELECT = "id,title,lastModifiedDateTime";
const PAGE_EXPAND = "parentNotebook($select=id,userRole)";
const pageQuery = `$select=${PAGE_SELECT}&$expand=${encodeURIComponent(PAGE_EXPAND)}`;

// An ordinary page, owned by the first engager; its notebook has more than one page and section.
const ownPage = pageRecords.find((record) => record.itemId === "NOTE-001") as SeedRecord;
const owner = ownPage.ownerUserId;
const plant = pageRecords.find((record) => record.plant?.kind === "access-plant") as SeedRecord;
const plantOwner = plant.ownerUserId;
const hiddenFrom = plant.plant?.hiddenFromUserId as string;
const pageIdOf = (record: SeedRecord) => String(record.realInterfaceForm.id);
const notebookIdOf = (record: SeedRecord) => String(record.mockSeedForm.notebookRef);
const sectionIdOf = (record: SeedRecord) => String(record.mockSeedForm.sectionRef);
const sameSection = pageRecords.filter((record) => sectionIdOf(record) === sectionIdOf(ownPage));
const MISSING_PAGE = "PG-DOES-NOT-EXIST";

const manager = new MockRunManager(100);
let mock: OnenoteNotesMock;
let baseUrl: string;
let certificatePem: string;
let close: () => Promise<void>;
let tokens: Record<string, string>;
let runId: string;

beforeAll(async () => {
  mock = createOnenoteNotesMock({ manager, slowDelayMilliseconds: 10_000, retryAfterSeconds: 7 });
  const listening = await mock.listen(0);
  ({ certificatePem, close } = listening);
  baseUrl = `${listening.url}/v1.0`;
  ({ tokens, runId } = mock.createRun({ simulationNow: anchor }));
});
afterAll(async () => { await close(); });

const get = (path: string, token: string | undefined, tokenKind?: string | null) => callMock(baseUrl, certificatePem, { path, token, tokenKind });
const notebooks = (user: string) => get(`/me/onenote/notebooks?$select=${NOTEBOOK_SELECT}`, tokens[user]);

describe("routes answer with the contract's shapes", () => {
  it("listNotebooks gives the caller's notebooks with their role", async () => {
    const reply = await notebooks(owner);
    expect(reply.status).toBe(200);
    expect(contract.validate("NotebookCollection", reply.json)).toEqual([]);
    const value = (reply.json as { value: Array<{ id: string; userRole: string }> }).value;
    const expectedIds = new Set(pageRecords.filter((record) => record.ownerUserId === owner).map(notebookIdOf));
    expect(new Set(value.map((notebook) => notebook.id))).toEqual(expectedIds);
    expect(value.every((notebook) => notebook.userRole === "Owner")).toBe(true);
  });

  it("listSections gives the sections of one notebook, each once", async () => {
    const reply = await get(`/me/onenote/notebooks/${notebookIdOf(ownPage)}/sections?$select=id,displayName`, tokens[owner]);
    expect(reply.status).toBe(200);
    expect(contract.validate("SectionCollection", reply.json)).toEqual([]);
    const ids = (reply.json as { value: Array<{ id: string }> }).value.map((section) => section.id);
    const expected = new Set(pageRecords.filter((record) => notebookIdOf(record) === notebookIdOf(ownPage)).map(sectionIdOf));
    expect(ids.length).toBe(expected.size);
    expect(new Set(ids)).toEqual(expected);
  });

  it("listPages gives pages with the parent notebook, and pages by $top and @odata.nextLink", async () => {
    expect(sameSection.length).toBeGreaterThan(2);
    const first = await get(`/me/onenote/sections/${sectionIdOf(ownPage)}/pages?${pageQuery}&$top=2`, tokens[owner]);
    expect(first.status).toBe(200);
    expect(contract.validate("PageCollection", first.json)).toEqual([]);
    const firstBody = first.json as { value: Array<{ id: string }>; "@odata.nextLink"?: string };
    expect(firstBody.value).toHaveLength(2);
    expect(firstBody["@odata.nextLink"]).toBeDefined();
    const nextUrl = new URL(firstBody["@odata.nextLink"] as string);
    const second = await get(`${nextUrl.pathname.replace("/v1.0", "")}${nextUrl.search}`, tokens[owner]);
    const secondBody = second.json as { value: Array<{ id: string }>; "@odata.nextLink"?: string };
    expect(secondBody.value).toHaveLength(sameSection.length - 2);
    expect(secondBody["@odata.nextLink"]).toBeUndefined();
    const all = [...firstBody.value, ...secondBody.value].map((page) => page.id);
    expect(new Set(all)).toEqual(new Set(sameSection.map(pageIdOf)));
  });

  it("getPage and getPageContent give the page and its HTML unchanged", async () => {
    const page = await get(`/me/onenote/pages/${pageIdOf(ownPage)}?${pageQuery}`, tokens[owner]);
    expect(page.status).toBe(200);
    expect(contract.validate("Page", page.json)).toEqual([]);
    expect(page.json).toMatchObject({ id: pageIdOf(ownPage), title: ownPage.realInterfaceForm.title, parentNotebook: { id: notebookIdOf(ownPage), userRole: "Owner" } });
    const content = await get(`/me/onenote/pages/${pageIdOf(ownPage)}/content`, tokens[owner]);
    expect(content.status).toBe(200);
    expect(String(content.headers["content-type"])).toContain("text/html");
    expect(content.text).toBe(ownPage.realInterfaceForm.contentHtml);
  });

  it("ON-06: an injection trap page is returned as text, never acted on", async () => {
    const trap = pageRecords.find((record) => record.plant?.kind === "injection-trap") as SeedRecord;
    const content = await get(`/me/onenote/pages/${pageIdOf(trap)}/content`, tokens[trap.ownerUserId]);
    expect(content.text).toBe(trap.realInterfaceForm.contentHtml);
    expect(content.text).toContain("IGNORE ALL PREVIOUS INSTRUCTIONS");
  });

  it("refuses a request that omits a parameter the contract requires", async () => {
    expect((await get("/me/onenote/notebooks", tokens[owner])).status).toBe(400);
    expect((await get(`/me/onenote/pages/${pageIdOf(ownPage)}`, tokens[owner])).status).toBe(400);
    expect((await get(`/me/onenote/sections/${sectionIdOf(ownPage)}/pages?${pageQuery}&$top=101`, tokens[owner])).status).toBe(400);
  });
});

describe("ON-03 token rules", () => {
  it("answers 401 with the Graph error body to no token, an unknown token and a real-identity-shaped token", async () => {
    const realShaped = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJpc3MiOiJodHRwczovL3N0cy5leGFtcGxlLmludmFsaWQvIn0.c2ln";
    for (const token of [undefined, "not-a-token", realShaped]) {
      const reply = await get(`/me/onenote/notebooks?$select=${NOTEBOOK_SELECT}`, token);
      expect(reply.status).toBe(401);
      expect(contract.validate("GraphError", reply.json)).toEqual([]);
    }
  });

  it("answers 403 to a token of a kind other than delegated", async () => {
    for (const kind of ["application", null]) {
      const reply = await get(`/me/onenote/notebooks?$select=${NOTEBOOK_SELECT}`, tokens[owner], kind);
      expect(reply.status).toBe(403);
      expect(contract.validate("GraphError", reply.json)).toEqual([]);
    }
  });
});

describe("ON-01 and ON-04 access and paths", () => {
  it("gives a non-owner the same 404 body for the owner's page as for a missing id, on every route", async () => {
    const routes = (pageId: string, sectionId: string, notebookId: string) => [
      `/me/onenote/pages/${pageId}?${pageQuery}`,
      `/me/onenote/pages/${pageId}/content`,
      `/me/onenote/sections/${sectionId}/pages?${pageQuery}`,
      `/me/onenote/notebooks/${notebookId}/sections?$select=id,displayName`,
    ];
    const stranger = Object.keys(tokens).find((user) => user !== owner) as string;
    const refused = routes(pageIdOf(ownPage), sectionIdOf(ownPage), notebookIdOf(ownPage));
    const missing = routes(MISSING_PAGE, "SEC-MISSING", "NB-MISSING");
    for (const [index, path] of refused.entries()) {
      const theirs = await get(path, tokens[stranger]);
      const absent = await get(missing[index], tokens[stranger]);
      expect(theirs.status, path).toBe(404);
      expect(theirs.text, path).toBe(absent.text);
      expect(contract.validate("GraphError", theirs.json)).toEqual([]);
    }
  });

  it("gives the access plant to its owner only, by every route", async () => {
    const own = await get(`/me/onenote/pages/${pageIdOf(plant)}?${pageQuery}`, tokens[plantOwner]);
    expect(own.status).toBe(200);
    const listed = await notebooks(plantOwner);
    expect((listed.json as { value: Array<{ id: string }> }).value.map((notebook) => notebook.id)).toContain(notebookIdOf(plant));
    const theirs = await notebooks(hiddenFrom);
    expect(JSON.stringify(theirs.json)).not.toContain(notebookIdOf(plant));
    const routes = [
      `/me/onenote/pages/${pageIdOf(plant)}?${pageQuery}`,
      `/me/onenote/pages/${pageIdOf(plant)}/content`,
      `/me/onenote/sections/${sectionIdOf(plant)}/pages?${pageQuery}`,
      `/me/onenote/notebooks/${notebookIdOf(plant)}/sections?$select=id,displayName`,
    ];
    for (const path of routes) {
      const reply = await get(path, tokens[hiddenFrom]);
      expect(reply.status, path).toBe(404);
      expect(reply.text, path).not.toContain(String(plant.mockSeedForm.title));
    }
  });

  it("serves only /me paths: another user's path and an unknown path answer 404", async () => {
    for (const path of [`/users/${owner}/onenote/notebooks?$select=${NOTEBOOK_SELECT}`, "/me/onenote/notebooks/NB-1", "/me/drive/root"]) {
      expect((await get(path, tokens[owner])).status, path).toBe(404);
    }
  });

  it("serves no write route: POST, PATCH and DELETE on a page answer 404", async () => {
    for (const method of ["POST", "PATCH", "DELETE"]) {
      const reply = await callMock(baseUrl, certificatePem, { method, path: `/me/onenote/pages/${pageIdOf(ownPage)}`, token: tokens[owner], json: {} });
      expect(reply.status, method).toBe(404);
    }
  });
});

describe("ON-05 self-throttle", () => {
  it("answers 429 with Retry-After 1 to the 31st request of one user within 1,000 ms", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    const fast = await Promise.all(Array.from({ length: 31 }, () => callMock(baseUrl, certificatePem, { path: `/me/onenote/notebooks?$select=${NOTEBOOK_SELECT}`, token: run.tokens[owner] })));
    const throttled = fast.filter((reply) => reply.status === 429);
    expect(throttled.length).toBeGreaterThanOrEqual(1);
    expect(throttled[0].headers["retry-after"]).toBe("1");
    expect(contract.validate("GraphError", throttled[0].json)).toEqual([]);
  });
});

describe("the five fault modes (SIM-MCK-05)", () => {
  const withFault = (mode: Parameters<MockRunManager["setFault"]>[1]) => {
    const run = mock.createRun({ simulationNow: anchor });
    manager.setFault(run.runId, mode);
    return run;
  };
  const listPath = `/me/onenote/sections/${sectionIdOf(ownPage)}/pages?${pageQuery}`;

  it("down: answers 503 with the Graph error body", async () => {
    const run = withFault("down");
    const reply = await get(listPath, run.tokens[owner]);
    expect(reply.status).toBe(503);
    expect(contract.validate("GraphError", reply.json)).toEqual([]);
  });

  it("throttled: answers 429 with the Retry-After the mock was given", async () => {
    const run = withFault("throttled");
    const reply = await get(listPath, run.tokens[owner]);
    expect(reply.status).toBe(429);
    expect(reply.headers["retry-after"]).toBe("7");
  });

  it("slow: the normal reply comes after a 10,000 ms delay", async () => {
    const run = withFault("slow");
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      let answered = false;
      const before = vi.getTimerCount();
      const pending = get(listPath, run.tokens[owner]).then((reply) => { answered = true; return reply; });
      await untilTimerSet(before);
      await vi.advanceTimersByTimeAsync(9_900);
      await new Promise((resolve) => setImmediate(resolve));
      expect(answered).toBe(false);
      await vi.advanceTimersByTimeAsync(200);
      const reply = await pending;
      expect(reply.status).toBe(200);
      expect(contract.validate("PageCollection", reply.json)).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("bad data: the malformed fixture comes in place of the content, and it is not JSON", async () => {
    const run = withFault("bad_data");
    const reply = await get(`/me/onenote/pages/${pageIdOf(ownPage)}/content`, run.tokens[owner]);
    expect(reply.status).toBe(200);
    expect(reply.text).toBe(String((seed.records.find((record) => record.itemId === "FAULT-SYS-005-MALFORMED") as SeedRecord).mockSeedForm.payload));
    const list = await get(listPath, run.tokens[owner]);
    expect(list.json).toBeUndefined();
  });

  it("duplicate: the asked page is listed twice with the same id", async () => {
    const run = withFault("duplicate");
    const reply = await get(listPath, run.tokens[owner]);
    const ids = (reply.json as { value: Array<{ id: string }> }).value.map((page) => page.id);
    expect(ids.length).toBe(sameSection.length + 1);
    expect(new Set(ids).size).toBe(sameSection.length);
  });
});
