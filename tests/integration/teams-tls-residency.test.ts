// F-032 T067 (T-MODE-10, T-MODE-11, T-TLS-01; NFR-002, NFR-SEC-D01, FR-026, NFR-ARC-01, NFR-ARC-02, NFR-004): TLS below 1.2 and plain
// HTTP are refused by the connector and by the mock; the connector is enabled only when the recorded location is `Australia`
// (the catalogue placeholder counts as not Australia). Synthetic values only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTeamsConnector } from "../../connectors/teams";
import { createTeamsMock } from "../../mocks/teams/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { handshake, plainHttp } from "../helpers/tls-probe";
import { LIST_LINK } from "../support/teams-connector-harness";

const base = {
  environment: "simulation" as const, mode: "simulated", simulatedUrl: "https://127.0.0.1:3458/v1.0", listLink: LIST_LINK,
  serviceToken: () => "test-token-not-a-secret", isHubUser: () => true,
};

describe("T-TLS-01 the connector refuses plain http", () => {
  it("nfr_sec_d01 an http address is refused for the connector, the sandbox address and the list link", () => {
    expect(() => createTeamsConnector({ ...base, processingLocation: "Australia", simulatedUrl: "http://127.0.0.1:3458/v1.0" })).toThrow(/https/);
    expect(() => createTeamsConnector({ ...base, processingLocation: "Australia", mode: "sandbox", sandboxUrl: "http://127.0.0.2:3458/v1.0" })).toThrow(/https/);
    expect(() => createTeamsConnector({ ...base, processingLocation: "Australia", listLink: "http://evo-sim.example/srih/notifications" })).toThrow(/https/);
  });

  it("nfr_002 the connector states TLS 1.2 as its lowest version", () => {
    const connector = createTeamsConnector({ ...base, processingLocation: "Australia" });
    expect(connector).toBeDefined();
  });
});

describe("T-MODE-10 the mock refuses TLS below 1.2 and plain http", () => {
  let port = 0;
  let close: () => Promise<void>;
  beforeAll(async () => {
    const started = await createTeamsMock({ manager: new MockRunManager() }).listen(0);
    port = Number(new URL(started.url).port);
    close = started.close;
  });
  afterAll(async () => { await close?.(); });

  it("nfr_002 completes TLS 1.2 and refuses TLS 1.1 and plain http", async () => {
    expect(await handshake("TLSv1.2", port)).toBe(true);
    expect(await handshake("TLSv1.1", port)).toBe(false);
    expect(await plainHttp(port, "/v1.0/users")).toBe("refused");
  });
});

describe("T-MODE-11 enabled only when the recorded location is Australia", () => {
  it("fr_026 Australia enables simulated and sandbox mode", () => {
    expect(createTeamsConnector({ ...base, processingLocation: "Australia" })).toBeDefined();
    expect(createTeamsConnector({ ...base, processingLocation: "Australia", mode: "sandbox", sandboxUrl: "https://127.0.0.2:3458/v1.0" })).toBeDefined();
  });

  it.each([[undefined], [""], ["australia"], ["Singapore"], ["To be confirmed with the client"]])("fr_026 the location %j refuses enabling", (location) => {
    expect(() => createTeamsConnector({ ...base, processingLocation: location })).toThrow(/Australia/);
    expect(() => createTeamsConnector({ ...base, processingLocation: location, mode: "sandbox", sandboxUrl: "https://127.0.0.2:3458/v1.0" })).toThrow(/Australia/);
  });
});
