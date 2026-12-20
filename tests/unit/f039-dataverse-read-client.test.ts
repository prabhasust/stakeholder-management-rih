// T-TLS-01 and T-PAGE-01 (F-039 FR-001, FR-007, FR-011): the shared read-only Dataverse client, against a stub transport.
import { describe, expect, it } from "vitest";
import {
  createDataverseReadClient, type DataverseReadSettings, type TransportReply, type TransportRequest,
} from "../../connectors/shared/dataverse-read-client";

const BASE = "https://dynamics.example.test";

function settings(overrides: Partial<DataverseReadSettings> = {}): DataverseReadSettings {
  return { baseUrl: BASE, minTlsVersion: "TLSv1.2", maxPages: 3, pageSize: 50, attemptTimeoutMilliseconds: 1000, ...overrides };
}

/** A transport that answers from a list, in order, and keeps every request it was given. */
function stubTransport(replies: TransportReply[]) {
  const seen: TransportRequest[] = [];
  const transport = async (request: TransportRequest): Promise<TransportReply> => {
    seen.push(request);
    const reply = replies.shift();
    if (reply === undefined) throw new Error("the stub has no more replies");
    return reply;
  };
  return { transport, seen };
}

const read = { path: "/api/data/v9.2/accounts", query: { $select: "name" }, accessToken: "test-only-synthetic-value", requestIdentifier: "req-1" };

describe("GET only (T-TLS-01)", () => {
  it.each(["POST", "PATCH", "PUT", "DELETE"])("refuses %s before any request is made", async (method) => {
    const { transport, seen } = stubTransport([]);
    const client = createDataverseReadClient(settings(), transport);
    await expect(client.send({ ...read, method } as never)).rejects.toMatchObject({ category: "bad_data" });
    expect(seen).toHaveLength(0);
  });

  it("sends the user's token, the request id and the OData headers on a GET", async () => {
    const { transport, seen } = stubTransport([{ status: 200, headers: {}, body: { value: [] } }]);
    await createDataverseReadClient(settings(), transport).send(read);
    expect(seen[0]).toMatchObject({
      method: "GET",
      url: `${BASE}/api/data/v9.2/accounts?$select=name`,
      headers: { authorization: "Bearer test-only-synthetic-value", "x-ms-client-request-id": "req-1", "odata-version": "4.0", prefer: "odata.maxpagesize=50" },
    });
  });
});

describe("transport safety (T-TLS-01)", () => {
  it("refuses an http address when it is built", () => {
    expect(() => createDataverseReadClient(settings({ baseUrl: "http://dynamics.example.test" }), stubTransport([]).transport)).toThrow(/https/);
  });

  it.each(["TLSv1", "TLSv1.1", "", "SSLv3"])("refuses TLS setting %s", (version) => {
    expect(() => createDataverseReadClient(settings({ minTlsVersion: version }), stubTransport([]).transport)).toThrow(/TLS 1\.2/);
  });
});

describe("paging (T-PAGE-01)", () => {
  const page = (value: unknown[], nextLink?: string): TransportReply =>
    ({ status: 200, headers: {}, body: nextLink === undefined ? { value } : { value, "@odata.nextLink": nextLink } });

  it("follows @odata.nextLink to the end", async () => {
    const { transport, seen } = stubTransport([
      page([1, 2], `${BASE}/api/data/v9.2/accounts?$skiptoken=a`),
      page([3], `${BASE}/api/data/v9.2/accounts?$skiptoken=b`),
      page([4]),
    ]);
    const result = await createDataverseReadClient(settings(), transport).readAllPages(read);
    expect(result).toEqual({ status: 200, rows: [1, 2, 3, 4] });
    expect(seen.map((request) => request.url)).toEqual([
      `${BASE}/api/data/v9.2/accounts?$select=name`,
      `${BASE}/api/data/v9.2/accounts?$skiptoken=a`,
      `${BASE}/api/data/v9.2/accounts?$skiptoken=b`,
    ]);
  });

  it("gives bad_data and makes 0 further calls when the next link is on another origin", async () => {
    const { transport, seen } = stubTransport([page([1], "https://elsewhere.example.test/api/data/v9.2/accounts?$skiptoken=a"), page([2])]);
    await expect(createDataverseReadClient(settings(), transport).readAllPages(read)).rejects.toMatchObject({ category: "bad_data" });
    expect(seen).toHaveLength(1);
  });

  it("gives bad_data, not a quietly shortened list, when more pages remain after maxPages", async () => {
    const link = `${BASE}/api/data/v9.2/accounts?$skiptoken=x`;
    const { transport, seen } = stubTransport([page([1], link), page([2], link), page([3], link), page([4])]);
    await expect(createDataverseReadClient(settings({ maxPages: 3 }), transport).readAllPages(read)).rejects.toMatchObject({ category: "bad_data" });
    expect(seen).toHaveLength(3);
  });

  it("returns a non-2xx reply as it is, so the connector decides what the status means", async () => {
    const { transport } = stubTransport([{ status: 403, headers: {}, body: { error: { code: "0x80040220", message: "no" } } }]);
    const result = await createDataverseReadClient(settings(), transport).readAllPages(read);
    expect(result).toEqual({ status: 403, rows: [], errorCode: "0x80040220" });
  });

  it("gives bad_data for a 2xx reply whose body has no value list", async () => {
    const { transport } = stubTransport([{ status: 200, headers: {}, body: { unreadable: true } }]);
    await expect(createDataverseReadClient(settings(), transport).readAllPages(read)).rejects.toMatchObject({ category: "bad_data" });
  });

  it("accepts a next link only on the same origin as the base address", () => {
    const client = createDataverseReadClient(settings(), stubTransport([]).transport);
    expect(client.sameOriginPath(`${BASE}/api/data/v9.2/accounts?$skiptoken=a`)).toBe("/api/data/v9.2/accounts?$skiptoken=a");
    expect(() => client.sameOriginPath("https://elsewhere.example.test/x")).toThrow();
  });
});
