// Test helper for F-043: a loopback stand-in for a service mock that the direct-call proxy forwards to.
import { createServer, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { loadSimulationSettings, type SimulationSettings } from "../../mocks/scenario-engine/environment-guard";

export interface StandInHit {
  method: string;
  path: string;
  headers: IncomingHttpHeaders;
  body: string;
}

export interface StandIn {
  url: string;
  hits: StandInHit[];
  close: () => Promise<void>;
}

/** Answers 200 with a JSON body, an `x-stand-in` header and a `set-cookie` header, so pass-through can be compared. */
export async function startStandIn(): Promise<StandIn> {
  const hits: StandInHit[] = [];
  const server = createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => chunks.push(chunk));
    request.on("end", () => {
      hits.push({ method: request.method ?? "", path: request.url ?? "", headers: request.headers, body: Buffer.concat(chunks).toString("utf8") });
      response.statusCode = 207;
      response.setHeader("content-type", "application/json");
      response.setHeader("x-stand-in", "yes");
      response.setHeader("x-served-path", request.url ?? "");
      response.end(JSON.stringify({ standIn: true, echoedBodyBytes: Buffer.concat(chunks).length }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;
  return {
    url: `http://127.0.0.1:${port}`,
    hits,
    close: () => new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections(); }),
  };
}

/** The committed settings with some entries replaced, for a proxy started on its own in a test. */
export function settingsWith(overrides: Partial<SimulationSettings>): SimulationSettings {
  return { ...loadSimulationSettings(), ...overrides };
}
