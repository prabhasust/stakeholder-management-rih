// T027 (FR-011, SC-006; T-OUT-01, BI-17, BI-18): the hub never calls the other assistant, and during a full run it connects only to the
// mocks it is meant to use. The catalogue's backends for an interface question are CON-01 (the sign-in), CON-05 (documents),
// CON-08 (records), CON-11 (the assistant) and CON-13 (the security tools' queue). In this process the token check is a fake and
// the security queue is held in memory, so the connections that can be seen are to the records, documents and assistant mocks.
//
// The connection spy is `Socket.prototype.connect`, which every http, https and tls connection of this process goes through, so it
// is the agent spy and the direct-call proxy at once for a BFF that has no outbound client of its own to wrap. The call the test
// itself makes to the hub's own port is not the hub's outbound call and is set aside.
//
// Regression guard: it needs the route of T023, so it cannot fail first. Its recorded mutation: a call from the route to a host that
// is not listed (an extra local port), and the test fails.
import { Socket } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startInterfaceWorld, type InterfaceWorld } from "../../helpers/interface-backend";
import { con18Items, requireCases } from "../../helpers/interface-key";
import { TEST_USER_KEYS } from "../../helpers/interface-users";

let hub: InterfaceWorld;
beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
afterAll(async () => { await hub?.close(); });

const portOf = (url: string) => Number(new URL(url).port);
const LOOPBACK = new Set(["127.0.0.1", "::1", "localhost"]);

/**
 * The host and port of every connection made while `run` runs. Two spies: one on the socket connect call, which every `http`,
 * `https` and `tls` connection goes through (the agent spy), and one on `fetch`, which does not use it (the direct-call proxy).
 */
async function connectionsDuring(run: () => Promise<void>): Promise<Array<{ host: string; port: number }>> {
  const connect = vi.spyOn(Socket.prototype, "connect");
  const fetched = vi.spyOn(globalThis, "fetch");
  try {
    await run();
    const sockets = connect.mock.calls.map((call) => {
      // net passes its own normalised array, an options object or a port and host.
      const [first, second] = call as unknown[];
      const options = (Array.isArray(first) ? first[0] : first) as { host?: string; port?: number } | number;
      return typeof options === "object" ? { host: options.host ?? "localhost", port: Number(options.port) } : { host: String(second ?? "localhost"), port: Number(options) };
    });
    const urls = fetched.mock.calls.map(([input]) => new URL(typeof input === "string" || input instanceof URL ? input : input.url));
    return [...sockets, ...urls.map((url) => ({ host: url.hostname, port: Number(url.port || (url.protocol === "https:" ? 443 : 80)) }))];
  } finally {
    connect.mockRestore();
    fetched.mockRestore();
  }
}

describe("T-OUT-01 the hub connects only to the mocks it uses (regression guard)", () => {
  it("makes every outbound connection of a full run to the records, documents or assistant mock, and none to anything else", async () => {
    const allowed = new Map([
      [portOf(hub.world.records.baseUrl), "records mock (CON-08)"],
      [portOf(hub.documents.url), "documents mock (CON-05)"],
      [portOf(hub.assistant.url), "assistant mock (CON-11)"],
    ]);
    const hubPort = portOf(hub.url);
    let asked = 0;
    const connections = await connectionsDuring(async () => {
      for (const item of con18Items()) {
        for (const user of TEST_USER_KEYS) {
          await hub.ask(user, item.question);
          asked += 1;
        }
      }
    });
    requireCases(asked, "T-OUT-01");
    // What the test sent to the hub itself is not the hub's outbound call.
    const outbound = connections.filter((connection) => connection.port !== hubPort);
    expect(outbound.filter((connection) => !LOOPBACK.has(connection.host)).map((connection) => `${connection.host}:${connection.port}`), "a host that is not this computer").toEqual([]);
    expect(outbound.filter((connection) => !allowed.has(connection.port)).map((connection) => `${connection.host}:${connection.port}`), "a port that is no listed mock").toEqual([]);
    // Not vacuous: the hub did reach the assistant and the records mock for the questions.
    const reached = new Set(outbound.map((connection) => allowed.get(connection.port)));
    expect(reached).toContain("assistant mock (CON-11)");
    expect(reached).toContain("records mock (CON-08)");
  }, 300_000);

  it("never sends the other assistant anything: the interface has no outbound client and no outbound adapter", async () => {
    const connections = await connectionsDuring(async () => {
      expect((await hub.ask("executiveBothScopes", con18Items()[0].question)).status).toBe(200);
    });
    // A reply is the answer to the call that asked: no connection is opened to the asking assistant or its address.
    expect(connections.some((connection) => !LOOPBACK.has(connection.host))).toBe(false);
  });
});
