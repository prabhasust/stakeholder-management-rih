// T022 (F-013 FR-024, FR-033, NFR-INT-06; TS-14, TS-23 web part): the records client the list, record page and
// form use. It calls only the backend-for-frontend, sends a new X-Request-Id on every request, keeps the search
// keyword out of the address, and starts again from page 1 when the backend says a cursor no longer fits the query.
import { describe, expect, it } from "vitest";
import { createRecordsClient, RecordsProblem } from "../../../apps/web/src/shared/records/records-client";

interface SentRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
}

const emptyPage = { records: [], pageSize: 25 };

function jsonReply(status: number, body: unknown, contentType = "application/json"): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": contentType } });
}

function problemReply(status: number, type: string, extra: Record<string, unknown> = {}): Response {
  const problem = { type: `urn:srih:problem:${type}`, title: "A title", status, requestId: crypto.randomUUID(), ...extra };
  return jsonReply(status, problem, "application/problem+json");
}

/** A fetch stand-in that records every request and answers from a list of replies, in order. */
function recordingFetch(replies: Response[]) {
  const sent: SentRequest[] = [];
  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    sent.push({
      url: String(input),
      method: init?.method ?? "GET",
      headers: { ...(init?.headers as Record<string, string>) },
      body: init?.body === undefined ? undefined : String(init.body),
    });
    const reply = replies.shift();
    if (reply === undefined) throw new Error("the test gave no reply for this request");
    return reply;
  };
  return { sent, fetchImpl: fetchImpl as typeof fetch };
}

function clientWith(replies: Response[]) {
  const recording = recordingFetch(replies);
  const client = createRecordsClient({ getToken: async () => "test-token", fetchImpl: recording.fetchImpl });
  return { client, sent: recording.sent };
}

describe("records client requests (FR-033, NFR-INT-06)", () => {
  it("fr_033 sends a new X-Request-Id on every request", async () => {
    const { client, sent } = clientWith([jsonReply(200, emptyPage), jsonReply(200, emptyPage)]);
    await client.listRecords("organisation", { fields: ["name"] });
    await client.listRecords("organisation", { fields: ["name"] });
    const ids = sent.map((request) => request.headers["X-Request-Id"]);
    expect(ids[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(ids[1]).toMatch(/^[0-9a-f-]{36}$/);
    expect(ids[0]).not.toBe(ids[1]);
  });

  it("nfr_int_06 calls only the backend-for-frontend's record doors, with the user's token", async () => {
    const record = { id: crypto.randomUUID() };
    const { client, sent } = clientWith([
      jsonReply(200, emptyPage),
      jsonReply(200, record),
      jsonReply(200, { ...emptyPage, count: 0 }),
    ]);
    await client.listRecords("organisation", { fields: ["name"] });
    await client.getRecord("organisation", record.id, ["name"]);
    await client.searchRecords("organisation", { keyword: "harbour", fields: ["name"] });
    for (const request of sent) {
      expect(request.url.startsWith("/api/v1/records/organisation")).toBe(true);
      expect(request.headers.Authorization).toBe("Bearer test-token");
    }
  });

  it("fr_008 asks for exactly the fields given, and passes filter, sort, order, archived and page size", async () => {
    const { client, sent } = clientWith([jsonReply(200, emptyPage)]);
    await client.listRecords("organisation", {
      fields: ["name", "status"],
      filter: { status: "Active" },
      sort: "name",
      order: "desc",
      includeArchived: true,
      pageSize: 10,
    });
    const query = new URL(sent[0]!.url, "https://hub.example").searchParams;
    expect(query.get("fields")).toBe("name,status");
    expect(query.get("filter[status]")).toBe("Active");
    expect(query.get("sort")).toBe("name");
    expect(query.get("order")).toBe("desc");
    expect(query.get("includeArchived")).toBe("true");
    expect(query.get("pageSize")).toBe("10");
  });

  it("fr_012 sends search as a POST with the keyword in the body, never in the address", async () => {
    const { client, sent } = clientWith([jsonReply(200, { ...emptyPage, count: 0 })]);
    await client.searchRecords("organisation", { keyword: "harbour", fields: ["name"] });
    expect(sent[0]!.method).toBe("POST");
    expect(sent[0]!.url).not.toContain("harbour");
    expect(JSON.parse(sent[0]!.body!)).toEqual({ keyword: "harbour", fields: ["name"] });
  });
});

describe("a cursor that no longer fits the query (FR-009, R-09)", () => {
  it("fr_009 reloads page 1 when the backend answers 400 naming cursor, and says it started again", async () => {
    const { client, sent } = clientWith([problemReply(400, "bad_request", { field: "cursor" }), jsonReply(200, emptyPage)]);
    const result = await client.listRecords("organisation", { fields: ["name"], cursor: "old-cursor" });
    expect(sent).toHaveLength(2);
    expect(new URL(sent[1]!.url, "https://hub.example").searchParams.has("cursor")).toBe(false);
    expect(result.startedAgain).toBe(true);
    expect(result.page).toEqual(emptyPage);
  });

  it("fr_009 reloads search page 1 the same way, still with the keyword in the body", async () => {
    const { client, sent } = clientWith([
      problemReply(400, "bad_request", { field: "cursor" }),
      jsonReply(200, { ...emptyPage, count: 0 }),
    ]);
    const result = await client.searchRecords("organisation", { keyword: "harbour", fields: ["name"], cursor: "old" });
    expect(JSON.parse(sent[1]!.body!)).toEqual({ keyword: "harbour", fields: ["name"] });
    expect(result.startedAgain).toBe(true);
  });

  it("fr_009 does not reload for a 400 naming another field", async () => {
    const { client, sent } = clientWith([problemReply(400, "bad_request", { field: "sort" })]);
    await expect(client.listRecords("organisation", { fields: ["name"], cursor: "c" })).rejects.toMatchObject({
      kind: "bad_request",
      field: "sort",
    });
    expect(sent).toHaveLength(1);
  });
});

describe("problems the client passes to the screen (FR-034, TS-38)", () => {
  it("fr_034 turns a problem reply into its type, read from the type and never from the title", async () => {
    const { client } = clientWith([problemReply(503, "outcome_unknown", { title: "Saved" })]);
    const failure = await client.getRecord("organisation", crypto.randomUUID(), ["name"]).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(RecordsProblem);
    expect((failure as RecordsProblem).kind).toBe("outcome_unknown");
  });

  it("fr_034 gives no_answer when the backend cannot be reached", async () => {
    const client = createRecordsClient({
      getToken: async () => "test-token",
      fetchImpl: (async () => { throw new TypeError("network down"); }) as typeof fetch,
    });
    await expect(client.listRecords("organisation", { fields: ["name"] })).rejects.toMatchObject({ kind: "no_answer" });
  });

  it("fr_034 treats an unknown problem type as unavailable (fail closed)", async () => {
    const { client } = clientWith([problemReply(500, "something_new")]);
    await expect(client.listRecords("organisation", { fields: ["name"] })).rejects.toMatchObject({ kind: "unavailable" });
  });

  it("fr_034 keeps the Retry-After seconds of a throttled reply", async () => {
    const reply = problemReply(429, "throttled");
    reply.headers.set("Retry-After", "30");
    const { client } = clientWith([reply]);
    await expect(client.listRecords("organisation", { fields: ["name"] })).rejects.toMatchObject({
      kind: "throttled",
      retryAfterSeconds: 30,
    });
  });
});

describe("writes (FR-024)", () => {
  it("fr_024 sends one Idempotency-Key per user action, reused by every retry of that action", async () => {
    const { client, sent } = clientWith([jsonReply(200, {}), jsonReply(200, {}), jsonReply(200, {})]);
    const firstAction = client.newWriteAction();
    await client.sendWrite(firstAction, { method: "PATCH", path: "/api/v1/proving/records/1", body: { name: "A" } });
    await client.sendWrite(firstAction, { method: "PATCH", path: "/api/v1/proving/records/1", body: { name: "A" } });
    const secondAction = client.newWriteAction();
    await client.sendWrite(secondAction, { method: "PATCH", path: "/api/v1/proving/records/1", body: { name: "B" } });
    const keys = sent.map((request) => request.headers["Idempotency-Key"]);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[0]);
    expect(sent[0]!.headers["X-Request-Id"]).not.toBe(sent[1]!.headers["X-Request-Id"]);
  });

  it("nfr_int_06 refuses a write to anything other than the backend-for-frontend", async () => {
    const { client, sent } = clientWith([]);
    const action = client.newWriteAction();
    await expect(
      client.sendWrite(action, { method: "POST", path: "https://elsewhere.example/api/x", body: {} }),
    ).rejects.toThrow();
    expect(sent).toHaveLength(0);
  });
});
