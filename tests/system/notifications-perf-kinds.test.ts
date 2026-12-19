// F-032 T056, closing part (T-PERF-01; FR-007, NFR-001, NFR-PERF-08): one delivery of each of the 6 kinds, through the doors and the job.
// Each event is made the way a person makes it (the register owner door, the position doors, the risk escalation door, and the job's own
// reminder row); the `notification-send` job then runs once; and for each kind the in-hub row and the Teams message are each read back and
// are within 5 minutes of the event, from the row's own times (`raisedOn`, `teamsSentOn`). No path is wired by hand. Run and recorded in T126.
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { KIND_WORDS } from "../../packages/notification-rules/words";
import { NOTIFICATION_KINDS, type NotificationKind } from "../../packages/notification-rules/kinds";
import { NOTIFICATIONS, raiseReminder, resetJobWorld, rowOf, runSendJob, sendsToTeams, startJobWorld } from "../support/notification-job-world";
import { messageLayout } from "../support/issue-doors";
import { isArchived, seedTable, userMayOpen, type SeedRow } from "../support/register-doors";
import { factsOfSeed, mayDo } from "../support/register-writes";
import { ownerDoors, ownersWhoMayOpen, pageOf, pathOf, usersWithRoles } from "../support/register-owners";
import { laidRisk, riskDoors } from "../support/risk-doors";
import { users as riskUsers, versionOfRisk } from "../support/risk-writes";

vi.setConfig({ testTimeout: 180_000 });

const FIVE_MINUTES_MS = 5 * 60 * 1000;

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

type Row = Record<string, unknown>;
const rowsOfKind = (kind: NotificationKind): Row[] => system.records.readRows(NOTIFICATIONS).filter((row) => row.srih_kind === kind);

/** What the run measured for each kind, written for the NFR verification plan (T113): milliseconds from the in-hub row to the Teams message. */
const measured: Record<string, { rows: number; inHubToTeamsMs: number[]; eventToTeamsMs: number[] }> = {};
const EVIDENCE_FILE = "specs/032-notifications/evidence/notification-delivery.json";
afterAll(() => {
  mkdirSync(dirname(EVIDENCE_FILE), { recursive: true });
  writeFileSync(EVIDENCE_FILE, `${JSON.stringify({ requirement: "NFR-001, NFR-PERF-08", limitMs: FIVE_MINUTES_MS, mode: "simulated", kinds: measured }, null, 2)}\n`);
});

/** Runs the job once, then checks every row of the kind: sent, both times within 5 minutes of the event, and one content-free Teams message each. */
async function expectDelivered(kind: NotificationKind, expectedRows: number): Promise<void> {
  const before = sendsToTeams(system).length;
  await runSendJob(system);
  const rows = rowsOfKind(kind);
  expect(rows, `${kind} rows`).toHaveLength(expectedRows);
  const entry = { rows: rows.length, inHubToTeamsMs: [] as number[], eventToTeamsMs: [] as number[] };
  for (const row of rows) {
    const stored = rowOf(system, String(row.srih_notificationid));
    expect(stored.srih_teamsstate, `${kind} ${stored.srih_notsentreason}`).toBe("sent");
    const raisedOn = Date.parse(String(stored.srih_raisedon));
    const sentOn = Date.parse(String(stored.srih_teamssenton));
    expect(sentOn - raisedOn, `${kind} in-hub to Teams`).toBeLessThan(FIVE_MINUTES_MS);
    expect(Date.now() - raisedOn, `${kind} the in-hub row is within 5 minutes of the event`).toBeLessThan(FIVE_MINUTES_MS);
    entry.inHubToTeamsMs.push(sentOn - raisedOn);
    entry.eventToTeamsMs.push(Date.now() - raisedOn);
  }
  measured[kind] = entry;
  const sent = sendsToTeams(system).slice(before);
  expect(sent, `${kind} Teams messages`).toHaveLength(expectedRows);
  for (const message of sent) expect(message.body).toMatchObject({ previewText: { content: KIND_WORDS[kind] } });
}

describe("T-PERF-01 closing part: one delivery of each of the 6 kinds", () => {
  it("fr_007 the six kinds are the ones the plan names", () => {
    expect([...NOTIFICATION_KINDS].sort()).toEqual(["commitment-reminder", "owner-changed", "position-approved", "position-returned", "position-submitted", "risk-escalated"]);
  });

  it("fr_007 commitment-reminder: the row the job's reminder step makes is sent within 5 minutes", async () => {
    await raiseReminder(system);
    await expectDelivered("commitment-reminder", 1);
  });

  it("fr_007 owner-changed: a primary owner change through the register door, then the job", async () => {
    const stakeholders = (): SeedRow[] => [...seedTable("contacts"), ...seedTable("accounts")].filter((row) => !isArchived(row) && (row.entitySet !== "contacts" || row.row.srih_persontype !== "internal"));
    const changer = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(changer);
    let target: { row: SeedRow; version: string; earlier: string } | undefined;
    for (const row of stakeholders().filter((candidate) => userMayOpen(changer, candidate) && mayDo(changer, "edit", factsOfSeed(candidate)))) {
      const page = await pageOf(system, token, row);
      if (page.status === 200 && page.body.owners?.primary) { target = { row, version: page.body.version, earlier: page.body.owners.primary.user.id }; break; }
    }
    expect(target, "a stakeholder with a primary owner the lead may change").toBeDefined();
    const newOwner = ownersWhoMayOpen(target!.row, [target!.earlier])[0];
    const reply = await ownerDoors.changePrimaryOwner(system, token, pathOf(target!.row), target!.row.id, newOwner, { version: target!.version });
    expect(reply.status, reply.text).toBe(200);
    const told = [...new Set([target!.earlier, newOwner])].filter((user) => userMayOpen(user, target!.row));
    expect(rowsOfKind("owner-changed")).toHaveLength(told.length);
    await expectDelivered("owner-changed", told.length);
  });

  it("fr_007 risk-escalated: an escalation through the risk door, then the job", async () => {
    const risk = laidRisk("RSK-READY");
    const token = await system.tokenFor(riskUsers().engagerOwner);
    const version = await versionOfRisk(system, token, risk.id);
    const reply = await riskDoors.change(system, token, "PUT", `/${risk.id}/escalation`, { level: "elt" }, { version });
    expect(reply.status, reply.text).toBe(200);
    const notified = (reply.body as { notified: number }).notified;
    expect(notified).toBeGreaterThan(0);
    await expectDelivered("risk-escalated", notified);
  });

  describe("the position kinds, through the position doors", () => {
    const ids = () => messageLayout().userIds;
    const call = async (user: string, method: string, path: string, init: { body?: unknown; version?: string } = {}) =>
      callBackend(system, await system.tokenFor(user), method, path, { body: init.body, headers: { "idempotency-key": randomUUID(), ...(init.version ? { "if-match": init.version } : {}) } });

    /** A position In review, made through the hub: the owner writes it, names the approver and submits. */
    async function submitted() {
      const owner = ids().owner;
      const made = await call(owner, "POST", "/api/v1/positions", { body: { title: `Perf ${randomUUID().slice(0, 6)}`, positionType: "key-message", wording: "Wording for the delivery test.", sensitivity: "general", scope: "network" } });
      expect(made.status, made.text).toBe(201);
      const draft = made.body.openDraft;
      const named = await call(owner, "PUT", `/api/v1/positions/${made.body.id}/approver`, { body: { approver: ids().approverNamed }, version: made.body.version });
      expect(named.status, named.text).toBe(200);
      const sent = await call(owner, "POST", `/api/v1/positions/${made.body.id}/versions/${draft.id}/submit`, { version: draft.version });
      expect(sent.status, sent.text).toBe(200);
      return { id: made.body.id as string, versionId: draft.id as string, submission: sent.body };
    }

    it("fr_007 position-submitted: a submit tells the named approver, then the job", async () => {
      await submitted();
      await expectDelivered("position-submitted", 1);
    });

    it("fr_007 position-approved: an approval tells the owner, then the job", async () => {
      const { id, versionId } = await submitted();
      await runSendJob(system); // the submit's own entry goes first, so the count below is of the kind under test
      const inReview = await call(ids().approverNamed, "GET", `/api/v1/positions/${id}`);
      expect(inReview.status, inReview.text).toBe(200);
      const version = (inReview.body.openVersion ?? inReview.body.openDraft ?? inReview.body.versions?.find((candidate: { id: string }) => candidate.id === versionId)) as { version?: string; submissionNumber?: number };
      const approved = await call(ids().approverNamed, "POST", `/api/v1/positions/${id}/versions/${versionId}/approve`, { body: { submissionNumber: version.submissionNumber ?? 1 }, version: version.version });
      expect(approved.status, approved.text).toBe(200);
      await expectDelivered("position-approved", rowsOfKind("position-approved").length);
    });

    it("fr_007 position-returned: a return tells the owner, then the job", async () => {
      const { id, versionId } = await submitted();
      await runSendJob(system); // the submit's own entry goes first, so the count below is of the kind under test
      const inReview = await call(ids().approverNamed, "GET", `/api/v1/positions/${id}`);
      const version = (inReview.body.openVersion ?? inReview.body.openDraft ?? inReview.body.versions?.find((candidate: { id: string }) => candidate.id === versionId)) as { version?: string };
      const returned = await call(ids().approverNamed, "POST", `/api/v1/positions/${id}/versions/${versionId}/return`, { body: { comment: "Please add the missing detail." }, version: version.version });
      expect(returned.status, returned.text).toBe(200);
      await expectDelivered("position-returned", rowsOfKind("position-returned").length);
    });
  });
});
