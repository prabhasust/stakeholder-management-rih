// F-039: a stand-in for the BFF's app-action door, so the app client mock can be tested alone (T025). It records what it
// was called with and answers with a reply a test chooses. It is not the BFF: it checks nothing but the shape of a call.
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

export interface StubCall {
  path: string;
  query: Array<[string, string]>;
  authorization: string | undefined;
  requestId: string | undefined;
}

export interface StubReply {
  status: number;
  body: unknown;
}

export interface StubBff {
  url: string;
  certificatePem: string;
  calls: StubCall[];
  /** What the stub answers with; the default is an allowed call with nothing returned. */
  answer: (call: StubCall) => StubReply;
  close(): Promise<void>;
}

const ACTIONS = ["list-stakeholders", "read-person", "read-organisation", "list-organisation-people"];

export async function startStubBff(): Promise<StubBff> {
  const files = createLocalCertificate();
  const certificatePem = readFileSync(files.certificatePath, "utf8");
  const stub: StubBff = {
    url: "",
    certificatePem,
    calls: [],
    answer: (call) => ({ status: 200, body: { action: call.path.split("/").pop(), items: [], nextCursor: null, heldBack: "no_class_approved" } }),
    close: () => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
  const server: Server = createServer({ key: readFileSync(files.keyPath), cert: certificatePem, minVersion: "TLSv1.2" }, (request, response) => {
    const url = new URL(request.url ?? "/", "https://127.0.0.1");
    const call: StubCall = {
      path: url.pathname,
      query: [...url.searchParams],
      authorization: request.headers.authorization,
      requestId: typeof request.headers["x-request-id"] === "string" ? request.headers["x-request-id"] : undefined,
    };
    stub.calls.push(call);
    const reply = ACTIONS.includes(call.path.split("/").pop() ?? "") ? stub.answer(call) : { status: 404, body: { title: "not_found" } };
    response.writeHead(reply.status, { "content-type": "application/json" });
    response.end(JSON.stringify(reply.body));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  stub.url = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return stub;
}
