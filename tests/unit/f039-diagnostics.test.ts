// T054 (F-039 FR-010, FR-014, NFR-SEC-L01): the payload-free diagnostics of each connector. A regression guard, because the
// connectors already write their lines. Each line has a fixed set of keys (the request identifier, the operation, the outcome
// category and the duration, and counts), and no record content, name, email, token or address.
// Mutation, run once and seen failing, then reverted: add the contact name to one connector's diagnostic string (the
// `operation` of CON-19's line, in `dynamics-connector.ts`) and the "no name, email or token" assertion fails.
// The Power App refusals' one `request.refused` line and one `access.denied` event are in tests/integration/f039-app-actions.test.ts.
import { describe, expect, it } from "vitest";
import { createDynamicsConnector } from "../../connectors/dynamics-365";
import type { DynamicsCallContext } from "../../connectors/dynamics-365/port";
import { simulatedDynamicsSettings } from "../../connectors/dynamics-365/settings";
import { createPowerAppsDoor } from "../../connectors/power-apps";
import { simulatedPowerAppsSettings } from "../../connectors/power-apps/settings";
import { createPowerPagesConnector } from "../../connectors/power-pages";
import type { PortalCallContext } from "../../connectors/power-pages/port";
import { simulatedPortalSettings } from "../../connectors/power-pages/settings";
import type { Transport, TransportReply, TransportRequest } from "../../connectors/shared/dataverse-read-client";

const VIEW = { dataClasses: ["public", "general", "general-personal"], residency: "Australia" };
const REQUEST_ID = "6f1c2c2e-0c53-4d0b-9a60-1d0e9b1f2a77";
const USER_TOKEN = "test-only-user-value-that-must-never-be-logged";
const SERVICE_TOKEN = "test-only-service-value-that-must-never-be-logged";
const NAME = "Synthetic Person Name";
const EMAIL = "synthetic.person@example.invalid";
const TEXT = "A synthetic submission text that must never be logged.";

/** The keys a connector's line may have; nothing else, so a new key is a decision, not an accident. */
const ALLOWED_KEYS = new Set([
  "target", "operation", "outcome", "durationMilliseconds", "retryCount", "omittedFieldNames", "requestIdentifier", "identity",
  "correlationIdentifier", "event", "reason", "category", "ruleId", "pageCount", "duplicateCount", "skippedMemberCount", "rejectedCount", "handedOnCount", "interruptedBy",
]);

function expectPayloadFree(lines: unknown[]): void {
  expect(lines.length).toBeGreaterThan(0);
  for (const line of lines as Array<Record<string, unknown>>) {
    expect(Object.keys(line).filter((key) => !ALLOWED_KEYS.has(key)), JSON.stringify(line)).toEqual([]);
  }
  const text = JSON.stringify(lines);
  for (const content of [USER_TOKEN, SERVICE_TOKEN, NAME, EMAIL, TEXT, "Bearer ", "127.0.0.1"]) expect(text, content).not.toContain(content);
}

function stubTransport(body: unknown): Transport {
  return async (_request: TransportRequest): Promise<TransportReply> => ({ status: 200, headers: {}, body });
}

describe("payload-free diagnostics [FR-010, NFR-SEC-L01]", () => {
  it("CON-19: each call's line has the request id, operation, outcome and duration and no name, email or token", async () => {
    const lines: unknown[] = [];
    const rows = { value: [{ contactid: "5eed0391-0000-4000-8000-000000000002", fullname: NAME, emailaddress1: EMAIL, accountid: null }] };
    const connector = createDynamicsConnector(simulatedDynamicsSettings(), { transport: stubTransport(rows), testOnlyCatalogueEntry: VIEW, diagnostics: (line) => lines.push(line) });
    const context: DynamicsCallContext = { identity: { kind: "signed-in", reference: "SEED-USER-001" }, userToken: USER_TOKEN, requestContext: { requestIdentifier: REQUEST_ID } };
    await connector.listContacts(context, {});
    expectPayloadFree(lines);
    expect(lines[lines.length - 1]).toMatchObject({ target: "CON-19", operation: "listContacts", requestIdentifier: REQUEST_ID });
    expect(lines[lines.length - 1]).toHaveProperty("durationMilliseconds");
    expect(lines[lines.length - 1]).toHaveProperty("outcome");
  });

  it("CON-21: the same for a read of submissions", async () => {
    const lines: unknown[] = [];
    const rows = { value: [{ srih_consultationsubmissionid: "5eed0393-0000-4000-8000-000000000001", srih_consultationreference: "CONS-SIM-001", srih_submittername: NAME, srih_submissiontext: TEXT, createdon: "2026-12-01T01:02:03Z" }] };
    const connector = createPowerPagesConnector(simulatedPortalSettings(), {
      transport: stubTransport(rows), testOnlyCatalogueEntry: VIEW, tokenSource: async () => SERVICE_TOKEN, diagnostics: (line) => lines.push(line),
    });
    const ids = new Set<string>();
    const context: PortalCallContext = { requestContext: { requestIdentifier: REQUEST_ID } };
    await connector.readNewSubmissions(context, { has: (id) => ids.has(id), addAll: (more) => more.forEach((id) => ids.add(id)), count: () => ids.size });
    expectPayloadFree(lines);
    expect(lines.some((line) => (line as { requestIdentifier?: string }).requestIdentifier === REQUEST_ID)).toBe(true);
  });

  it("a disabled connector emits connector_disabled once, with a reason and nothing else of the settings", () => {
    const dynamics: unknown[] = [];
    createDynamicsConnector(simulatedDynamicsSettings({ mode: "live", environment: "client" }), { diagnostics: (line) => dynamics.push(line) });
    expect(dynamics).toEqual([{ target: "CON-19", event: "connector_disabled", reason: "live_refused" }]);
    const portal: unknown[] = [];
    createPowerPagesConnector(simulatedPortalSettings({ mode: "live", environment: "client" }), { diagnostics: (line) => portal.push(line) });
    expect(portal).toEqual([{ target: "CON-21", event: "connector_disabled", reason: "live_refused" }]);
    const apps: unknown[] = [];
    createPowerAppsDoor(simulatedPowerAppsSettings({ mode: "live", environment: "client" }), { diagnostics: (line) => apps.push(line) });
    expect(apps).toEqual([{ target: "CON-20", event: "connector_disabled", reason: "live_refused" }]);
  });
});
