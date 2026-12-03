// Starts a mock-control server on a free loopback port for tests, and stops it afterwards.
import type { AddressInfo } from "node:net";
import { createMockControlServer, type MockControlServerOptions } from "../../mocks/shared/mock-control-server";

export interface RunningMockServer {
  baseUrl: string;
  stop(): Promise<void>;
}

/** Listens on 127.0.0.1 with a free port. */
export async function startMockServer(options: MockControlServerOptions = {}): Promise<RunningMockServer> {
  const server = createMockControlServer(options);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    stop: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
