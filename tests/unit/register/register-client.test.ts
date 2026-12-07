// F-014 T015 (FR-001, NFR-INT-06, FE-17, BE-20): the register screens' client. It calls only the backend-for-frontend's
// register doors on the app's own origin, with the user's token and a new X-Request-Id on every request; search is a
// POST with the keyword in the body, never in the address; a failure becomes F-013's RecordsProblem, read from the
// problem's type.
import { describe, expect, it } from "vitest";
import { createRegisterClient } from "../../../apps/web/src/features/register/register-client";
import { RecordsProblem } from "../../../apps/web/src/shared/records/records-client";

interface SentRequest { url: string; method: string; headers: Record<string, string>; body?: string }

const emptyCardPage = { cards: [], pageSize: 25 };

function jsonReply(status: number, body: unknown, contentType = "application/json"): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": contentType } });
}

/** A fetch stand-in that records every request and answers from a list of replies, in order. */
function clientWith(replies: Response[]) {
  const sent: SentRequest[] = [];
  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    sent.push({ url: String(input), method: init?.method ?? "GET", headers: { ...(init?.headers as Record<string, string>) }, body: init?.body === undefined ? undefined : String(init.body) });
    const reply = replies.shift();
    if (reply === undefined) throw new Error("the test gave no reply for this request");
    return reply;
  };
  const client = createRegisterClient({ getToken: async () => "test-token", fetchImpl: fetchImpl as typeof fetch });
  return { client, sent };
}

describe("register client requests (NFR-INT-06)", () => {
  it("nfr_int_06 every read door goes to the backend-for-frontend's register paths, with the token and a new request id", async () => {
    const id = crypto.randomUUID();
    const { client, sent } = clientWith([
      jsonReply(200, emptyCardPage), jsonReply(200, { ...emptyCardPage, count: 0 }), jsonReply(200, { id }), jsonReply(200, { id }),
      jsonReply(200, emptyCardPage), jsonReply(200, { values: [], pageSize: 25 }),
    ]);
    await client.listStakeholders({ kind: "person" });
    await client.searchStakeholders({ keyword: "harbour" });
    await client.getPersonRecord(id);
    await client.getOrganisationRecord(id);
    await client.listOrganisationPeople(id, {});
    await client.listReferenceValues("role", { includeRetired: true });
    expect(sent.map((request) => request.url.split("?")[0])).toEqual([
      "/api/v1/register/stakeholders", "/api/v1/register/stakeholders/search", `/api/v1/register/people/${id}`,
      `/api/v1/register/organisations/${id}`, `/api/v1/register/organisations/${id}/people`, "/api/v1/register/reference-values/role",
    ]);
    for (const request of sent) {
      expect(request.headers.Authorization).toBe("Bearer test-token");
      expect(request.headers["X-Request-Id"]).toMatch(/^[0-9a-f-]{36}$/);
    }
    expect(new Set(sent.map((request) => request.headers["X-Request-Id"])).size).toBe(sent.length);
  });

  it("fr_001 passes the list's filters and paging in the address", async () => {
    const { client, sent } = clientWith([jsonReply(200, emptyCardPage)]);
    const organisation = crypto.randomUUID();
    await client.listStakeholders({ kind: "person", organisation, status: "active", includeArchived: true, pageSize: 10, cursor: "c1" });
    const query = new URL(sent[0]!.url, "https://hub.example").searchParams;
    expect(Object.fromEntries(query)).toEqual({ kind: "person", organisation, status: "active", includeArchived: "true", pageSize: "10", cursor: "c1" });
  });

  it("be_20 sends search as a POST with the keyword in the body, never in the address", async () => {
    const { client, sent } = clientWith([jsonReply(200, { ...emptyCardPage, count: 0 })]);
    await client.searchStakeholders({ keyword: "harbour", kind: "person" });
    expect(sent[0]!.method).toBe("POST");
    expect(sent[0]!.url).toBe("/api/v1/register/stakeholders/search");
    expect(JSON.parse(sent[0]!.body!)).toEqual({ keyword: "harbour", kind: "person" });
  });

  it("fr_034 a problem reply becomes F-013's RecordsProblem, read from its type", async () => {
    const problem = { type: "urn:srih:problem:not_found", title: "Saved", status: 404, requestId: crypto.randomUUID() };
    const { client } = clientWith([jsonReply(404, problem, "application/problem+json")]);
    const failure = await client.getPersonRecord(crypto.randomUUID()).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(RecordsProblem);
    expect((failure as RecordsProblem).kind).toBe("not_found");
  });
});
