// F-027 T058 (T-FLT-04, and the view part of T-FLT-08; FR-026, FR-030): a reply the hub cannot trust is refused whole:
// a broken body, more rows than CON10_MAX_ROWS or a longer body than CON10_MAX_REPLY_BYTES. Nothing is shown, and the
// connector logs it without any value.
import { afterAll, describe, expect, it, vi } from "vitest";
import { startFaultSystem, type FaultSystem } from "../helpers/reports-faults";

let faults: FaultSystem | undefined;
afterAll(async () => { await faults?.stop(); }, 60_000);

/** Refused as unreadable: 502, a problem document and no figure. */
async function expectNothingShown(system: FaultSystem): Promise<void> {
  const reply = await system.ask();
  expect([reply.status, reply.body.type]).toEqual([502, "urn:srih:problem:bad_data"]);
  expect(reply.body).not.toHaveProperty("areas");
}

describe("T-FLT-04 a reply the hub cannot trust", () => {
  it("fr_030 malformed rows are 502, nothing is shown, and a log entry names no value", async () => {
    faults = await startFaultSystem();
    faults.fault("bad_data");
    const written = vi.spyOn(process.stdout, "write");

    await expectNothingShown(faults);

    const logged = written.mock.calls.map(([text]) => String(text)).filter((text) => text.includes("reports-connector"));
    written.mockRestore();
    expect(logged.some((line) => line.includes("\"outcome\":\"bad_data\""))).toBe(true);
    expect(logged.join("")).not.toContain("SIMULATED DATA");
    await faults.stop();
    faults = undefined;
  }, 300_000);

  it.each([
    ["CON10_MAX_ROWS", "1"],
    ["CON10_MAX_REPLY_BYTES", "200"],
  ])("fr_030 a reply over %s is 502", async (name, limit) => {
    faults = await startFaultSystem({ reportsHarness: { variables: { [name]: limit } } });
    await expectNothingShown(faults);
    await faults.stop();
    faults = undefined;
  }, 300_000);
});
