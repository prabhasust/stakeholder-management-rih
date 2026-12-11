// T028 (shared interface half): T-SHR-01 and the 401 and 403 refusals of the ports contract (refusal 6), on both
// connectors against their mocks (FR-009, FR-011, FR-018, FR-023). `health()` and `capabilities()` answer; every
// failure is a shared category; no caller value reaches `Authorization`; each call leaves a payload-free diagnostic.
// The CON-15 cases pass from T040; the CON-16 cases from T046 (the portal connector is not built before then).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PublicFeedsPort, PublicSourceCallContext } from "../../connectors/public-sources/port";
import { SHARED_ERROR_CATEGORIES, type ConnectorResult } from "../../connectors/shared/result";
import { CircuitBreaker } from "../../connectors/shared/circuit-breaker";
import {
  daysFromT, FEEDS_SERVICE_PERSONA_ID, PORTAL_SERVICE_PERSONA_ID, startPublicSources, type PublicSourcesHarness, type SourceRun,
} from "../helpers/public-sources-harness";
import { connectFeeds, connectPortal, FEEDS_SOURCE_ID, PORTAL_SOURCE_ID } from "../helpers/public-sources-connectors";

const ORG = "City and Environment Directorate";
const SEEDED_RECEIPT = "RCPT-740001XX";
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
// The shared categories of F-002, plus `not_allowed` which F-006 added to the same list (connectors/shared/types.ts).
const SHARED_CATEGORIES: string[] = [...SHARED_ERROR_CATEGORIES, "not_allowed"];

let harness: PublicSourcesHarness;
beforeAll(async () => { harness = await startPublicSources(); });
afterAll(async () => { await harness.close(); });

const feedsContext: PublicSourceCallContext = { sourceId: FEEDS_SOURCE_ID };
const portalContext: PublicSourceCallContext = { sourceId: PORTAL_SOURCE_ID };

/** One call on CON-15: the directory read. (The same refusals on every operation are in tests/security/public-sources-outbound.test.ts.) */
function readDirectory(port: PublicFeedsPort, context: PublicSourceCallContext): Promise<ConnectorResult<unknown>> {
  const start = port.startPosition("directory", daysFromT(-30).toISOString(), ORG);
  if (start.status !== "success") throw new Error("startPosition failed");
  return port.readDirectoryChanges(context, start.value);
}

const failureCategoryOf = (result: ConnectorResult<unknown>): string | undefined => (result.status === "failure" ? result.error.category : undefined);

describe("FR-023 a wrong persona or an unknown credential is refused, with one request each (ports contract refusal 6)", () => {
  describe("CON-15 readDirectoryChanges", () => {
    it("fr_023 a credential issued on the run for the portal identity gives forbidden after one request", async () => {
      const run: SourceRun = harness.newRun("feeds");
      const { port } = connectFeeds(harness, run, { persona: PORTAL_SERVICE_PERSONA_ID });
      const result = await readDirectory(port, feedsContext);
      expect(failureCategoryOf(result)).toBe("forbidden");
      expect(harness.feedsMock.requestLog(run.runId)).toHaveLength(1);
    });

    it("fr_023 a credential nobody issued gives unauthorised after one request", async () => {
      const run: SourceRun = harness.newRun("feeds");
      const before = harness.feedsMock.unattributedRequests().length;
      const { port } = connectFeeds(harness, run, { token: "test-only-token-nobody-issued" });
      const result = await readDirectory(port, feedsContext);
      expect(failureCategoryOf(result)).toBe("unauthorised");
      expect(harness.feedsMock.unattributedRequests().length - before).toBe(1);
    });
  });

  describe("CON-16 readSubmissionReceipt", () => {
    it("fr_023 a credential issued on the run for the feeds identity gives forbidden after one request", async () => {
      const run: SourceRun = harness.newRun("portal");
      const { port } = await connectPortal(harness, run, { persona: FEEDS_SERVICE_PERSONA_ID });
      const result = await port.readSubmissionReceipt(portalContext, SEEDED_RECEIPT);
      expect(failureCategoryOf(result)).toBe("forbidden");
      expect(harness.portalMock.requestLog(run.runId)).toHaveLength(1);
    });

    it("fr_023 a credential nobody issued gives unauthorised after one request", async () => {
      const run: SourceRun = harness.newRun("portal");
      const before = harness.portalMock.unattributedRequests().length;
      const { port } = await connectPortal(harness, run, { token: "test-only-token-nobody-issued" });
      const result = await port.readSubmissionReceipt(portalContext, SEEDED_RECEIPT);
      expect(failureCategoryOf(result)).toBe("unauthorised");
      expect(harness.portalMock.unattributedRequests().length - before).toBe(1);
    });
  });
});

describe("T-SHR-01 health, capabilities, categories, credential and diagnostics (FR-011)", () => {
  it("fr_011 CON-15 health says ready, the mode and the approved source", () => {
    const { port } = connectFeeds(harness, harness.newRun("feeds"));
    expect(port.health()).toEqual({ status: "ready", mode: "simulated", sourceIds: [FEEDS_SOURCE_ID] });
  });

  it("fr_011 CON-15 health says disabled when the mode is sandbox, and when it is live", () => {
    const run = harness.newRun("feeds");
    expect(connectFeeds(harness, run, { mode: "sandbox" }).port.health().status).toBe("disabled");
    expect(connectFeeds(harness, run, { mode: "live" }).port.health().status).toBe("disabled");
  });

  it("fr_011 CON-15 health says breaker_open while the breaker holds calls back", () => {
    const openBreaker = new CircuitBreaker(30_000);
    openBreaker.recordFailure();
    const { port } = connectFeeds(harness, harness.newRun("feeds"), { breaker: openBreaker });
    expect(port.health().status).toBe("breaker_open");
  });

  it("fr_011 CON-15 capabilities answers with a list", () => {
    expect(connectFeeds(harness, harness.newRun("feeds")).port.capabilities().length).toBeGreaterThan(0);
  });

  it("fr_011 CON-16 health and capabilities answer, disabled included", async () => {
    const run = harness.newRun("portal");
    const ready = (await connectPortal(harness, run)).port;
    expect(ready.health()).toEqual({ status: "ready", mode: "simulated", sourceIds: [PORTAL_SOURCE_ID] });
    expect(ready.capabilities().length).toBeGreaterThan(0);
    expect((await connectPortal(harness, run, { mode: "sandbox" })).port.health().status).toBe("disabled");
  });

  it("fr_011 every failure the connectors report is a shared category", async () => {
    const run = harness.newRun("feeds");
    const { port } = connectFeeds(harness, run, { persona: PORTAL_SERVICE_PERSONA_ID });
    const refusedByTheMock = await readDirectory(port, feedsContext);
    const refusedBeforeAnyCall = await readDirectory(port, { sourceId: "SYS-099-unknown" });
    expect(SHARED_CATEGORIES).toContain(failureCategoryOf(refusedByTheMock));
    expect(SHARED_CATEGORIES).toContain(failureCategoryOf(refusedBeforeAnyCall));
  });

  it("fr_011 a value a caller adds as an Authorization header never replaces the service credential", async () => {
    const run = harness.newRun("feeds");
    const { port } = connectFeeds(harness, run);
    const context: PublicSourceCallContext = { sourceId: FEEDS_SOURCE_ID, extraFields: { authorization: "Bearer the-caller-token", Authorization: "Bearer the-caller-token" } };
    const result = await readDirectory(port, context);
    expect(result.status).toBe("success");
    expect(harness.feedsMock.requestLog(run.runId)[0].persona).toBe(FEEDS_SERVICE_PERSONA_ID);
  });

  it("fr_011 each call leaves a diagnostic with a request id, a duration and a retry count", async () => {
    const run = harness.newRun("feeds");
    const { port, diagnostics } = connectFeeds(harness, run);
    await readDirectory(port, feedsContext);
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0].requestIdentifier).toMatch(UUID_V4);
    expect(diagnostics[0].durationMilliseconds).toBeGreaterThanOrEqual(0);
    expect(diagnostics[0].retryCount).toBe(0);
    expect(diagnostics[0].target).toBe(FEEDS_SOURCE_ID);
  });

  it("fr_011 a refused call leaves a diagnostic too, with its category as the outcome", async () => {
    const { port, diagnostics } = connectFeeds(harness, harness.newRun("feeds"));
    await readDirectory(port, { sourceId: "SYS-099-unknown" });
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0].outcome).toContain("not_allowed");
  });

  it("fr_011 CON-16 leaves a diagnostic with a request id, a duration and a retry count", async () => {
    const run = harness.newRun("portal");
    const { port, diagnostics } = await connectPortal(harness, run);
    await port.readSubmissionReceipt(portalContext, SEEDED_RECEIPT);
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0].requestIdentifier).toMatch(UUID_V4);
    expect(diagnostics[0].retryCount).toBe(0);
  });
});
