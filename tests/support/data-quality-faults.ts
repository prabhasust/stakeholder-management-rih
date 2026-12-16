// F-031 (TS-45, "the fault clause"): one door call under the records mock's five fault modes. A read gives 503 or 429 and never a
// partial reply; a write gives 503, 429 or `outcome_unknown` and the record is re-read to prove nothing was half written.
// CON-08's circuit breaker opens after five failures, so the throttled, down and slow modes each get a system of their own (as
// F-014's read-fault test does). Test-only.
import { expect } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "./register-doors";

export type OneCall = (system: StartedSystem) => Promise<DoorReply>;

/** How many fault runs the clause made. TS-45's coverage test (T111) reads it and fails when it is 0. */
export const faultRuns: { count: number } = { count: 0 };

async function onOwnSystem(fault: "throttled" | "down" | "slow", call: OneCall): Promise<DoorReply> {
  const own = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  try {
    own.records.setFault(fault);
    faultRuns.count += 1;
    return await call(own);
  } finally {
    await own.stop();
  }
}

/** A problem body of the given type with the request id, and nothing internal in it. */
export function expectProblem(reply: DoorReply, status: number, types: readonly string[], label: string): void {
  expect(reply.status, `${label}: ${reply.text}`).toBe(status);
  expect(String(reply.headers["content-type"]), label).toContain("application/problem+json");
  expect(types.map((type) => `urn:srih:problem:${type}`), label).toContain(reply.body.type);
  expect(reply.body.requestId, label).toBe(reply.requestId);
  expect(reply.text, label).not.toMatch(/at \w+ \(|https?:\/\/|srih_|stack|retryable|category/);
}

/**
 * The read clause: throttled gives 429 with Retry-After of 1 to 60 seconds, down and slow give 503 unavailable (slow after waiting
 * past the connector's attempt limit), bad data gives 503 and no reply body of the door, duplicate gives 200 (`onDuplicate` checks it).
 */
export async function expectReadFaults(call: OneCall, shared: StartedSystem, label: string, onDuplicate: (reply: DoorReply) => void): Promise<void> {
  const throttled = await onOwnSystem("throttled", call);
  expectProblem(throttled, 429, ["throttled"], `${label} throttled`);
  const retryAfter = Number(throttled.headers["retry-after"]);
  expect(retryAfter, `${label} Retry-After`).toBeGreaterThanOrEqual(1);
  expect(retryAfter, `${label} Retry-After`).toBeLessThanOrEqual(60);
  expectProblem(await onOwnSystem("down", call), 503, ["unavailable"], `${label} down`);
  const started = Date.now();
  expectProblem(await onOwnSystem("slow", call), 503, ["unavailable"], `${label} slow`);
  expect(Date.now() - started, `${label} slow waits`).toBeGreaterThan(8_000);
  shared.records.setFault("bad_data");
  try {
    faultRuns.count += 1;
    expectProblem(await call(shared), 503, ["unavailable"], `${label} bad data`);
  } finally {
    shared.records.setFault("none");
  }
  shared.records.setFault("duplicate");
  try {
    faultRuns.count += 1;
    onDuplicate(await call(shared));
  } finally {
    shared.records.setFault("none");
  }
}

/**
 * The write clause: each mode gives 429, 503 unavailable or 503 outcome_unknown, never a success and never a stack. `unchanged`
 * re-reads the record on a healthy system and proves the change was not made (a slow store may have made it, so slow is exempt).
 */
export async function expectWriteFaults(call: OneCall, shared: StartedSystem, label: string, unchanged: () => Promise<void>): Promise<void> {
  for (const fault of ["throttled", "down"] as const) {
    const reply = await onOwnSystem(fault, call);
    expectProblem(reply, fault === "throttled" ? 429 : 503, fault === "throttled" ? ["throttled"] : ["unavailable", "outcome_unknown"], `${label} ${fault}`);
  }
  expectProblem(await onOwnSystem("slow", call), 503, ["unavailable", "outcome_unknown"], `${label} slow`);
  shared.records.setFault("bad_data");
  try {
    faultRuns.count += 1;
    expectProblem(await call(shared), 503, ["unavailable", "outcome_unknown"], `${label} bad data`);
  } finally {
    shared.records.setFault("none");
  }
  await unchanged();
}
