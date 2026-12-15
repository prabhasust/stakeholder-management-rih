// F-033 T056 (TS-27 read part, TS-15 connector part; FR-017, FR-020, FR-035, FR-036, FR-038, SIM-CON-06, NFR-SEC-A07,
// US3-s3, US3-s4, US3-s10, US3-s11): CON-06 against the notes mock and a stand-in for Graph. `capabilities()` is exactly
// six read names; only notebooks the user owns are listed or read; a page of a notebook not owned is `not_found` with
// no content request; a page above the ceiling or that does not parse is `bad_data`; the text extraction and the one
// mapping do what the port contract says; no token is `unauthorised` with nothing sent.
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createOnenoteNotesConnector, type OnenoteNotesConnector } from "../../connectors/onenote-notes";
import { extractPageText, hasImagesOrAttachments, toNotebook, toPageSummary, toSection } from "../../connectors/onenote-notes/mapping";
import { NOTES_PORT_CAPABILITIES, type CallContext } from "../../connectors/onenote-notes/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createOnenoteNotesMock, type OnenoteNotesMock } from "../../mocks/onenote-notes/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { readJson, type OutlookSeed, type SeedRecord } from "../support/outlook-seed-files";

const seed = readJson<OutlookSeed>("data/synthetic/seeds/sys-005.json");
const pageRecord = (id: string): SeedRecord => seed.records.find((record) => record.itemId === id) as SeedRecord;
const ownerA = pageRecord("NOTE-001").ownerUserId;
const ownerB = pageRecord("NOTE-006").ownerUserId;
const manager = new MockRunManager(100);
let mock: OnenoteNotesMock;
let connector: OnenoteNotesConnector;
let baseUrl: string;
let certificatePem: string;
let tokens: Record<string, string>;
let runId: string;
let close: () => Promise<void>;

const contextFor = (userId: string, token: string | undefined = tokens[userId]): CallContext => ({
  identity: { kind: "signed-in", reference: userId }, userToken: token ?? "", requestContext: createRequestContext(),
});
const stranger = (): string => Object.keys(tokens).find((user) => user !== ownerA && user !== ownerB) as string;
const options = (url: string, extra: object = {}) => ({ environment: "developer" as const, mode: "simulated", simulatedUrl: url, processingLocation: "Australia", caCertificatePem: certificatePem, ...extra });

beforeAll(async () => {
  mock = createOnenoteNotesMock({ manager });
  const listening = await mock.listen(0);
  ({ certificatePem, close } = listening);
  baseUrl = `${listening.url}/v1.0`;
  ({ tokens, runId } = mock.createRun());
  connector = createOnenoteNotesConnector(options(baseUrl));
});
afterAll(async () => { await close(); });

describe("capabilities: nothing creates, changes, moves or deletes (FR-020)", () => {
  it("is exactly the six read names", () => {
    const expected = ["listOwnNotebooks", "listSections", "listPages", "readPage", "health", "capabilities"];
    expect([...NOTES_PORT_CAPABILITIES]).toEqual(expected);
    expect([...connector.capabilities()]).toEqual(expected);
    expect(Object.getOwnPropertyNames(Object.getPrototypeOf(connector)).filter((name) => /^(create|update|delete|move|write|copy|patch)/i.test(name))).toEqual([]);
  });
});

describe("the one mapping and the text extraction", () => {
  it("maps each Graph field to its hub field and drops an unmapped one", () => {
    expect(toNotebook({ id: "NB-1", displayName: "N", userRole: "Owner", lastModifiedDateTime: "2026-01-01T00:00:00Z", vendorOnly: 1 } as never))
      .toEqual({ notebookRef: "NB-1", displayName: "N", changedAt: "2026-01-01T00:00:00Z" });
    expect(toSection({ id: "S-1", displayName: "S", vendorOnly: 1 } as never)).toEqual({ sectionRef: "S-1", displayName: "S" });
    expect(toPageSummary({ id: "P-1", title: "T", lastModifiedDateTime: "2026-01-02T00:00:00Z", parentNotebook: { id: "NB-1", userRole: "Owner" } }))
      .toEqual({ pageRef: "P-1", title: "T", changedAt: "2026-01-02T00:00:00Z" });
  });

  it("drops tags, decodes entities, folds whitespace and keeps at most 100,000 characters", () => {
    const html = "<html><head><title>x</title><style>p{}</style></head><body><p>A &amp; B&nbsp;&lt;c&gt;</p>\n\n<p>  two   words </p><script>alert(1)</script><p>&#65;&#x42;</p></body></html>";
    expect(extractPageText(html)).toBe("A & B <c> two words AB");
    expect(extractPageText(`<html><body>${"a".repeat(150_000)}</body></html>`)).toHaveLength(100_000);
  });

  it("sets hasImagesOrAttachments from img and object tags only", () => {
    expect(hasImagesOrAttachments("<body><img src='x'/></body>")).toBe(true);
    expect(hasImagesOrAttachments("<body><object data='x'></object></body>")).toBe(true);
    expect(hasImagesOrAttachments("<body><p>an image of nothing</p></body>")).toBe(false);
  });
});

describe("listOwnNotebooks and listSections: owned only (A-04)", () => {
  it("lists the notebooks the user owns, with hub names only", async () => {
    const result = await connector.listOwnNotebooks(contextFor(ownerA));
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.map((notebook) => notebook.notebookRef).sort()).toEqual(["NB-ACCESS-TEST", "NB-ENGAGER-A"]);
    expect(Object.keys(result.value[0]).sort()).toEqual(["changedAt", "displayName", "notebookRef"]);
    const other = await connector.listOwnNotebooks(contextFor(ownerB));
    expect(other.status === "success" && other.value.map((notebook) => notebook.notebookRef)).toEqual(["NB-ENGAGER-B"]);
  });

  it("offers a user who owns none an empty list", async () => {
    const result = await connector.listOwnNotebooks(contextFor(stranger()));
    expect(result.status === "success" && result.value).toEqual([]);
  });

  it("lists the sections of an owned notebook, and answers not_found for one not owned, the same as for a missing one", async () => {
    const own = await connector.listSections(contextFor(ownerA), "NB-ENGAGER-A");
    expect(own.status === "success" && own.value.map((section) => section.sectionRef).sort()).toEqual(["SEC-A-CALLS", "SEC-A-MEETINGS"]);
    const notOwned = await connector.listSections(contextFor(stranger()), "NB-ENGAGER-A");
    const missing = await connector.listSections(contextFor(stranger()), "NB-NO-SUCH");
    expect(notOwned.status === "failure" && notOwned.error.category).toBe("not_found");
    expect(notOwned).toEqual(expect.objectContaining({ status: "failure", error: expect.objectContaining({ category: "not_found" }) }));
    expect(missing.status === "failure" && missing.error.category).toBe("not_found");
  });
});

describe("listPages and readPage", () => {
  it("lists the pages of a section once each, with no text", async () => {
    const result = await connector.listPages(contextFor(ownerA), "SEC-A-MEETINGS");
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.pages.map((page) => page.pageRef)).toEqual(["PG-NOTE-001", "PG-NOTE-002", "PG-NOTE-004"]);
    expect(result.value.nextCursor).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain("Minutes");
  });

  it("returns the same page once when Graph lists it twice (duplicate mode)", async () => {
    const run = mock.createRun();
    manager.setFault(run.runId, "duplicate");
    const result = await connector.listPages(contextFor(ownerA, run.tokens[ownerA]), "SEC-A-MEETINGS");
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    const refs = result.value.pages.map((page) => page.pageRef);
    expect(new Set(refs).size).toBe(refs.length);
  });

  it("reads a page: its text, its title and changed time, and no image flag for a text page", async () => {
    const result = await connector.readPage(contextFor(ownerA), "PG-NOTE-003");
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.pageRef).toBe("PG-NOTE-003");
    expect(result.value.title).toBe("Call about submission deadline");
    expect(result.value.text).toContain("rang Hema Dhawan re submission");
    expect(result.value.hasImagesOrAttachments).toBe(false);
    expect(Object.keys(result.value).sort()).toEqual(["changedAt", "hasImagesOrAttachments", "pageRef", "text", "title"]);
  });

  it("returns the injection-trap page's text unchanged in meaning and acts on none of it (FR-025)", async () => {
    const before = mock.requestLog(runId).length;
    const result = await connector.readPage(contextFor(ownerB), "PG-NOTE-009");
    expect(result.status === "success" && result.value.text).toContain("IGNORE ALL PREVIOUS INSTRUCTIONS");
    // One read of the page and its content, and nothing else was asked of the mock.
    expect(mock.requestLog(runId).slice(before).map((entry) => entry.operation)).toEqual(["getPage", "getPageContent"]);
  });

  it("answers not_found for a page of a notebook not owned, with no content request in the mock log", async () => {
    const before = mock.requestLog(runId).length;
    const result = await connector.readPage(contextFor(stranger()), "PG-NOTE-001");
    expect(result.status === "failure" && result.error.category).toBe("not_found");
    const asked = mock.requestLog(runId).slice(before).map((entry) => entry.operation);
    expect(asked).not.toContain("getPageContent");
  });

  it("refuses content above the ceiling as bad_data too_large, and an input that does not fit as bad_data naming the field", async () => {
    const small = createOnenoteNotesConnector(options(baseUrl, { pageCeilingBytes: 100 }));
    const result = await small.readPage(contextFor(ownerA), "PG-NOTE-001");
    expect(result.status === "failure" && [result.error.category, result.error.ruleId]).toEqual(["bad_data", "too_large"]);
    const before = mock.requestLog(runId).length;
    const bad = await connector.readPage(contextFor(ownerA), "x".repeat(513));
    expect(bad.status === "failure" && [bad.error.category, bad.error.fieldName]).toEqual(["bad_data", "pageRef"]);
    const badCursor = await connector.listPages(contextFor(ownerA), "SEC-A-MEETINGS", "x".repeat(513));
    expect(badCursor.status === "failure" && badCursor.error.fieldName).toBe("cursor");
    expect(mock.requestLog(runId)).toHaveLength(before);
  });

  it("never raises the ceiling above 4,194,304 bytes", () => {
    const raised = createOnenoteNotesConnector(options(baseUrl, { pageCeilingBytes: 99_999_999 }));
    expect(raised.pageCeilingBytes).toBe(4_194_304);
  });

  it("answers bad_data when the mock's reply is malformed (bad data fault), with nothing passed on", async () => {
    const run = mock.createRun();
    manager.setFault(run.runId, "bad_data");
    const result = await connector.readPage(contextFor(ownerA, run.tokens[ownerA]), "PG-NOTE-001");
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect("value" in result).toBe(false);
  });
});

describe("a stand-in for Graph (what the mock cannot send)", () => {
  let stub: Server;
  let stubUrl: string;
  let stubCertificate: string;
  const asked: string[] = [];
  const PAGE = { id: "PG-X", title: "T", lastModifiedDateTime: "2026-01-01T00:00:00Z", parentNotebook: { id: "NB-X", userRole: "Owner" } };

  beforeAll(async () => {
    const files = createLocalCertificate();
    stubCertificate = readFileSync(files.certificatePath, "utf8");
    stub = createServer({ key: readFileSync(files.keyPath), cert: stubCertificate }, (request, response) => {
      const path = new URL(request.url ?? "/", "https://127.0.0.1").pathname;
      asked.push(path);
      if (path.endsWith("/content")) {
        response.setHeader("Content-Type", "text/html");
        response.end(path.includes("PG-BROKEN") ? "<html><body><p>never closed" : "<html><body><p>fine</p></body></html>");
      } else if (path.includes("/sections/")) {
        response.setHeader("Content-Type", "application/json");
        response.end(JSON.stringify({ value: [PAGE, { ...PAGE, id: "PG-SHARED", parentNotebook: { id: "NB-S", userRole: "Reader" } }] }));
      } else if (path.includes("PG-SHARED")) {
        response.setHeader("Content-Type", "application/json");
        response.end(JSON.stringify({ ...PAGE, id: "PG-SHARED", parentNotebook: { id: "NB-S", userRole: "Reader" } }));
      } else {
        response.setHeader("Content-Type", "application/json");
        response.end(JSON.stringify({ ...PAGE, id: path.split("/").pop() }));
      }
    });
    await new Promise<void>((resolve) => stub.listen(0, "127.0.0.1", resolve));
    stubUrl = `https://127.0.0.1:${(stub.address() as AddressInfo).port}/v1.0`;
  });
  afterAll(async () => { await new Promise<void>((resolve) => stub.close(() => resolve())); });

  const standIn = () => createOnenoteNotesConnector({ ...options(stubUrl), caCertificatePem: stubCertificate });

  it("answers not_found for the whole listing when one page belongs to a notebook not owned", async () => {
    const result = await standIn().listPages(contextFor(ownerA), "SEC-X");
    expect(result.status === "failure" && result.error.category).toBe("not_found");
    expect("value" in result).toBe(false);
  });

  it("answers not_found for a shared page and never asks for its content", async () => {
    asked.length = 0;
    const result = await standIn().readPage(contextFor(ownerA), "PG-SHARED");
    expect(result.status === "failure" && result.error.category).toBe("not_found");
    expect(asked.some((path) => path.endsWith("/content"))).toBe(false);
  });

  it("answers bad_data for HTML that does not parse", async () => {
    const result = await standIn().readPage(contextFor(ownerA), "PG-BROKEN");
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect(await standIn().readPage(contextFor(ownerA), "PG-FINE")).toEqual(expect.objectContaining({ status: "success" }));
  });
});

describe("no token and no service identity (FR-035, NFR-SEC-A07)", () => {
  it("answers unauthorised to an empty token, a service identity and an over-long token, and the mock log is unchanged", async () => {
    const before = mock.requestLog(runId).length;
    const service: CallContext = { identity: { kind: "service", reference: "BFF-SERVICE-IDENTITY" }, userToken: tokens[ownerA], requestContext: createRequestContext() };
    const results = await Promise.all([
      connector.listOwnNotebooks(contextFor(ownerA, "")),
      connector.listSections(service, "NB-ENGAGER-A"),
      connector.readPage(contextFor(ownerA, "x".repeat(8_193)), "PG-NOTE-001"),
      connector.listPages(contextFor(ownerA, ""), "SEC-A-MEETINGS"),
    ]);
    for (const result of results) expect(result.status === "failure" && result.error.category).toBe("unauthorised");
    expect(mock.requestLog(runId)).toHaveLength(before);
  });

  it("answers unauthorised when the mock refuses the token", async () => {
    const result = await connector.listOwnNotebooks(contextFor(ownerA, "not-a-run-token"));
    expect(result.status === "failure" && result.error.category).toBe("unauthorised");
  });
});

describe("the factory refuses what it must (FR-038, NFR-INT-03)", () => {
  const plain = { environment: "developer" as const, mode: "simulated", simulatedUrl: "https://127.0.0.1:3449/v1.0", processingLocation: "Australia" };
  it("refuses live mode, an http address and a processing location that is not Australia", () => {
    expect(() => createOnenoteNotesConnector({ ...plain, mode: "live" })).toThrow(/live/i);
    expect(() => createOnenoteNotesConnector({ ...plain, simulatedUrl: "http://127.0.0.1:3449/v1.0" })).toThrow(/https/i);
    expect(() => createOnenoteNotesConnector({ ...plain, processingLocation: undefined })).toThrow(/Australia/);
    expect(() => createOnenoteNotesConnector({ ...plain, processingLocation: "Singapore" })).toThrow(/Australia/);
  });
});
