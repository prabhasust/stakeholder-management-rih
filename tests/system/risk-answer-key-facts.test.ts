// F-023 T094 (FR-003, FR-004, FR-013, FR-014, FR-018, FR-027; SC-001, SC-003, SC-006): the rest of the risk answer key
// against the started system: every escalation event, every rating and band, and the linked person's page of each link
// case. Each part counts what it compared and fails when that is nothing.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { EscalationResult } from "../../apps/web/src/features/risks/risk-client";
import type { RiskAnswerKey } from "../../data/synthetic/risk-answer-key";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { registerDoors } from "../support/register-doors";
import { entriesFor, riskDoors, riskKey, riskLayout } from "../support/risk-doors";
import { prepareOutcome } from "../support/risk-outcomes";
import { versionOfRisk } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(10_000) }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => system.records.reset());

type Entry = RiskAnswerKey["entries"][number];
type KeyEvent = Entry["events"][number];

const riskWithId = (id: string) => riskLayout().risks.find((risk) => risk.id === id)!;

const eventRows = (riskId: string) => system.records.readRows("srih_escalationevents")
  .filter((row) => row._srih_risk_value === riskId)
  .map((row) => ({ level: String(row.srih_level), recipients: JSON.parse(String(row.srih_recipients)) as string[], notNotifiedCount: Number(row.srih_notnotifiedcount) }));

const storedForm = (event: KeyEvent) => ({ level: event.level, recipients: event.recipients, notNotifiedCount: event.notNotifiedCount });

/** An event the pack seeded: the stored rows of that risk and level must hold exactly it. */
function expectSeededEvent(label: string, event: KeyEvent) {
  expect(eventRows(event.riskId).filter((row) => row.level === event.level), label).toContainEqual(storedForm(event));
}

/** An event the key expects from an escalation: set the case's contact list, escalate, and compare what was made. */
async function expectNewEvent(label: string, entry: Entry, event: KeyEvent) {
  const admin = riskLayout().userIds.admin;
  const change = entry.outcomes.find((outcome) => outcome.attempt === "change-contacts" && outcome.allowed)
    ?? riskKey().entries.find((other) => other.caseId === entry.caseId && other.seededUser === admin)?.outcomes[0];
  if (change) expect((await (await prepareOutcome(system, admin, change))()).status, label).toBe(200);

  const token = await system.tokenFor(riskLayout().userIds.lead);
  const version = await versionOfRisk(system, token, event.riskId);
  const reply = await riskDoors.change(system, token, "PUT", `/${event.riskId}/escalation`, { level: event.level }, { version });
  expect(reply.status, `${label} ${reply.text}`).toBe(200);
  const result = reply.body as unknown as EscalationResult;
  expect([result.notified, result.notNotifiedCount, result.noContactsSet], label)
    .toEqual([event.recipients.length, event.notNotifiedCount, event.noContactsSet]);
  expect(eventRows(event.riskId), label).toEqual([storedForm(event)]);
}

describe("T094 escalation events (FR-013, FR-014)", () => {
  it("fr_013 every event of the key: recipients, the number not notified and the no-contacts flag", async () => {
    const ran = { seeded: 0, made: 0 };
    for (const entry of riskKey().entries) {
      for (const event of entry.events) {
        const label = `${entry.caseId} ${entry.seededUser} ${event.level}`;
        system.records.reset();
        if (riskWithId(event.riskId).events.length > 0) {
          expectSeededEvent(label, event);
          ran.seeded += 1;
        } else {
          await expectNewEvent(label, entry, event);
          ran.made += 1;
        }
      }
    }
    console.info("Answer-key events compared:", ran);
    expect(ran.seeded).toBeGreaterThan(0);
    expect(ran.made).toBeGreaterThan(0);
    expect(ran.seeded + ran.made).toBe(riskKey().entries.flatMap((entry) => entry.events).length);
  }, 300_000);
});

describe("T094 ratings and bands (FR-003, FR-004)", () => {
  it("fr_003 every rating of the key is the one the risk page gives, and a user who may not open it gets none", async () => {
    const ran = { compared: 0, hidden: 0 };
    for (const entry of riskKey().entries) {
      for (const expected of entry.ratings ?? []) {
        const label = `${entry.caseId} ${entry.seededUser}`;
        const reply = await riskDoors.get(system, await system.tokenFor(entry.seededUser), expected.riskId);
        if ((entry.page as { found?: boolean }).found === false) {
          expect(reply.status, label).toBe(404);
          ran.hidden += 1;
          continue;
        }
        expect(reply.status, `${label} ${reply.text}`).toBe(200);
        const view = reply.body as { rating: number; band: { id: string } | null };
        expect([view.rating, view.band?.id ?? null], label).toEqual([expected.rating, expected.bandId]);
        ran.compared += 1;
      }
    }
    console.info("Answer-key ratings:", ran);
    expect(ran.compared).toBeGreaterThan(0);
  }, 300_000);
});

describe("T094 the linked person's page (FR-018)", () => {
  it("fr_018 for each link case, the person's page lists the risk only when the key shows the user that link", async () => {
    const ran = { listed: 0, leftOut: 0 };
    for (const entry of entriesFor("RSK-6")) {
      const page = entry.page as { riskId: string; found: boolean; peopleIds?: string[] };
      const risk = riskWithId(page.riskId);
      for (const link of risk.links) {
        const label = `${entry.caseId} ${entry.seededUser} ${link.personId}`;
        const shown = page.found && (page.peopleIds ?? []).includes(link.personId);
        const reply = await registerDoors.getPersonRecord(system, await system.tokenFor(entry.seededUser), link.personId);
        const risks = reply.status === 200 ? (reply.body as { linked: { risks: Array<{ id: string; title: string; status: string }> } }).linked.risks : [];
        const row = risks.find((each) => each.id === risk.id);
        if (shown) {
          expect(reply.status, label).toBe(200);
          expect(row, label).toMatchObject({ title: risk.title, status: risk.status });
          ran.listed += 1;
        } else {
          expect(row, label).toBeUndefined();
          ran.leftOut += 1;
        }
      }
    }
    console.info("Linked person pages compared:", ran);
    expect(ran.listed).toBeGreaterThan(0);
  }, 300_000);
});
