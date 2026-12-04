// Integration test: a part that cannot start is reported, and the command fails. FR-030, T-INT-START-FAIL.
// F-013 T015: started through the shared helper, which rejects with the command's exit code; the occupied port is
// given as a test-only port override. Under LS-04 a failure stops every part that started.
import { mkdtempSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { PortPlan } from "../../scripts/local-system/system-definition";
import { startSystem, SystemStartFailed } from "../helpers/started-system";

let blocker: net.Server | undefined;
afterEach(async () => {
  await new Promise<void>((resolve) => { if (blocker) blocker.close(() => resolve()); else resolve(); });
  blocker = undefined;
});

async function occupyPort(): Promise<number> {
  blocker = net.createServer();
  await new Promise<void>((resolve) => blocker!.listen(0, "127.0.0.1", resolve));
  return (blocker.address() as net.AddressInfo).port;
}

/** Starts with one port taken; returns the lines written and the failure the helper rejected with. */
async function startWithTaken(part: keyof PortPlan): Promise<{ lines: string[]; failure: SystemStartFailed }> {
  const taken = await occupyPort();
  const lines: string[] = [];
  const failure = await startSystem({
    write: (line) => lines.push(line), outputFolder: mkdtempSync(join(tmpdir(), "f043-start-")), portOverrides: { [part]: taken },
  }).then(() => { throw new Error("The start succeeded with a taken port."); }, (error: unknown) => error as SystemStartFailed);
  return { lines, failure };
}

const readyLine = (part: string) => new RegExp(`^local-start: part=${part}( url=\\S+)? result=ready$`);

describe("F-043 local start failure", () => {
  it("FR-030 a part whose port is in use prints failure, never ready, and the command reports failure", async () => {
    const { lines, failure } = await startWithTaken("engine");
    expect(failure).toBeInstanceOf(SystemStartFailed);
    expect(lines.some((line) => line.startsWith("local-start: part=scenario-engine result=failure"))).toBe(true);
    expect(lines.some((line) => readyLine("scenario-engine").test(line))).toBe(false);
    expect(lines.some((line) => readyLine("mock-control").test(line))).toBe(true);
  });

  it("FR-030 a failure does not stop the other parts from being reported", async () => {
    const { lines, failure } = await startWithTaken("proxy");
    expect(failure).toBeInstanceOf(SystemStartFailed);
    expect(lines.some((line) => line.startsWith("local-start: part=direct-call-proxy result=failure"))).toBe(true);
    expect(lines.some((line) => readyLine("ring-fence-probe").test(line))).toBe(true);
    expect(lines.some((line) => line.startsWith("local-start: elapsed-seconds="))).toBe(true);
  });

  it("FR-030 the process exit code is 1 when any part failed", async () => {
    const { failure } = await startWithTaken("engine");
    expect(failure.exitCode).toBe(1);
  });
});
