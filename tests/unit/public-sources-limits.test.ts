// T050: the waits between tries and the request limiter of CON-15 (FR-012; research R-08, A-05; T-FLT-07, T-RATE-01).
// A throwaway loopback source answers from a list and records when each request arrived, on a fake clock
// (tests/helpers/fake-clock.ts), so a wait of 2,000 ms costs no real time. `Math.random` is fixed, because the shared
// retry helper takes its jitter from it: 0.5 gives the exact wait, 0 the shortest (-20 %) and 1 the longest (+20 %).
import { afterEach, describe, expect, it, vi } from "vitest";
import { createPublicFeedsConnector } from "../../connectors/public-sources/index";
import type { PublicFeedsPort } from "../../connectors/public-sources/port";
import { SIMULATION_NOW } from "../helpers/public-sources-harness";
import { runOnFakeClock, useFakeClock } from "../helpers/fake-clock";
import { EMPTY_PAGE, startScriptedReplies, type ScriptedReply, type ScriptedRepliesSource } from "../helpers/scripted-replies-source";

const SOURCE_ID = "SYS-013-test-source";
const ORGANISATION = "City and Environment Directorate";
const SECOND = 1000;
const UNAVAILABLE: ScriptedReply = { status: 503 };

let source: ScriptedRepliesSource | undefined;
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  await source?.close();
  source = undefined;
});

/** CON-15 reading the scripted source, with no mock and no run behind it. */
function connectTo(address: string): PublicFeedsPort {
  return createPublicFeedsConnector({
    environment: "developer",
    mode: "simulated",
    approvedSources: [{ sourceId: SOURCE_ID, baseAddress: address, processingLocation: "Australia" }],
    credentialSource: { getCredential: async () => "MOCK-TOKEN-test" },
    now: () => SIMULATION_NOW,
  });
}

function readOnce(port: PublicFeedsPort) {
  const start = port.startPosition("directory", new Date(SIMULATION_NOW.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(), ORGANISATION);
  if (start.status !== "success") throw new Error("startPosition failed");
  return port.readDirectoryChanges({ sourceId: SOURCE_ID }, start.value);
}

describe("T-FLT-07 the waits between tries are 1,000 ms and 2,000 ms, spread by 20 % (FR-012, CF-10)", () => {
  it.each([
    { where: "the middle of the spread", random: 0.5, firstWait: 1_000, secondWait: 2_000 },
    { where: "the shortest wait, 20 % less", random: 0, firstWait: 800, secondWait: 1_600 },
    { where: "the longest wait, 20 % more", random: 1, firstWait: 1_200, secondWait: 2_400 },
  ])("fr_012 with the random source at $where the waits are $firstWait ms and $secondWait ms", async ({ random, firstWait, secondWait }) => {
    vi.spyOn(Math, "random").mockReturnValue(random);
    source = await startScriptedReplies([UNAVAILABLE, UNAVAILABLE, EMPTY_PAGE]);
    const port = connectTo(source.address);
    useFakeClock();

    const result = await runOnFakeClock(readOnce(port));

    expect(result).toMatchObject({ status: "success", retryCount: 2 });
    expect(source.arrivals).toHaveLength(3);
    expect(source.arrivals[1] - source.arrivals[0]).toBe(firstWait);
    expect(source.arrivals[2] - source.arrivals[1]).toBe(secondWait);
  });

  it("fr_012 three tries are all there are: a third failure ends the read as unavailable", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    source = await startScriptedReplies([UNAVAILABLE]);
    const port = connectTo(source.address);
    useFakeClock();

    const result = await runOnFakeClock(readOnce(port));

    expect(result).toMatchObject({ status: "failure", error: { category: "unavailable" }, retryCount: 2 });
    expect(source.arrivals).toHaveLength(3);
  });

  it("fr_012 a wait the source asked for is honoured, and the whole call never passes 45,000 ms", async () => {
    vi.spyOn(Math, "random").mockReturnValue(1);
    source = await startScriptedReplies([{ status: 429, headers: { "retry-after": "30" } }]);
    const port = connectTo(source.address);
    useFakeClock();

    const result = await runOnFakeClock(readOnce(port));

    // The first wait of 30,000 ms fits the budget; a second would not, so the read ends as throttled with the wait.
    expect(result).toMatchObject({ status: "failure", error: { category: "throttled", retryAfterMilliseconds: 30 * SECOND } });
    expect(source.arrivals).toHaveLength(2);
    expect(source.arrivals[1] - source.arrivals[0]).toBeGreaterThanOrEqual(30 * SECOND);
    expect(result.durationMilliseconds).toBeLessThanOrEqual(45 * SECOND);
  });
});

describe("T-RATE-01 the request limiter is 10 a second; the 11th is delayed, and a read that cannot get a turn is throttled (A-05, CF-07)", () => {
  it("fr_012 ten reads go at once, the 11th goes a second later, and every read succeeds", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    source = await startScriptedReplies([EMPTY_PAGE]);
    const port = connectTo(source.address);
    useFakeClock();

    const results = await runOnFakeClock((async () => {
      const done = [];
      for (let read = 1; read <= 11; read += 1) done.push(await readOnce(port));
      return done;
    })());

    expect(results.every((result) => result.status === "success")).toBe(true);
    expect(source.arrivals).toHaveLength(11);
    expect(source.arrivals[9] - source.arrivals[0]).toBe(0);
    expect(source.arrivals[10] - source.arrivals[9]).toBeGreaterThanOrEqual(SECOND);
    expect(source.arrivals[10] - source.arrivals[9]).toBeLessThanOrEqual(1.2 * SECOND);
  });

  it("fr_012 31 reads at once: 30 get a turn within their tries, the 31st is throttled and sent no request", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    source = await startScriptedReplies([EMPTY_PAGE]);
    const port = connectTo(source.address);
    useFakeClock();

    const results = await runOnFakeClock(Promise.all(Array.from({ length: 31 }, () => readOnce(port))));

    const throttled = results.filter((result) => result.status === "failure");
    expect(results.filter((result) => result.status === "success")).toHaveLength(30);
    expect(throttled).toHaveLength(1);
    expect(throttled[0]).toMatchObject({ error: { category: "throttled" } });
    expect(source.arrivals).toHaveLength(30);
  });
});
