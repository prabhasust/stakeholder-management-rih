// F-023 (FR-005; pr feedback 1): a new risk that was stored but could not be read back is answered "could not confirm".
// Sending the same request again must answer that risk, never make a second one.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type * as RiskDoors from "../../services/bff/src/api/risk-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { riskDoors } from "../support/risk-doors";
import { newRiskBody, users } from "../support/risk-writes";

/** How many of the next reads of a risk page fail. The backend runs in this process, so its read can be replaced. */
const readBack = vi.hoisted(() => ({ failures: 0 }));
vi.mock("../../services/bff/src/api/risk-doors", async (importOriginal) => {
  const real = await importOriginal<typeof RiskDoors>();
  const getRiskDoor: typeof real.getRiskDoor = async (services, call) => {
    if (readBack.failures === 0) return real.getRiskDoor(services, call);
    readBack.failures -= 1;
    return { kind: "problem", problem: { kind: "unavailable" } };
  };
  return { ...real, getRiskDoor };
});

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const riskCount = () => system.records.readRows("srih_risks").length;

describe("a retry of a new risk (FR-005)", () => {
  it("fr_005 after 'could not confirm', the same Idempotency-Key answers the one risk already made", async () => {
    const token = await system.tokenFor(users().lead);
    const key = randomUUID();
    const send = () => riskDoors.change(system, token, "POST", "", newRiskBody(), { key });
    const before = riskCount();

    readBack.failures = 1;
    const first = await send();
    expect([first.status, (first.body as { type: string }).type], first.text).toEqual([503, "urn:srih:problem:outcome_unknown"]);
    expect(riskCount()).toBe(before + 1);

    const again = await send();
    expect(again.status, again.text).toBe(201);
    expect(again.body).toMatchObject({ title: newRiskBody().title });
    expect(riskCount()).toBe(before + 1);
  });
});
