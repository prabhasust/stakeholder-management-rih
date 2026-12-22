// F-032 T073 (T-LIST-04 to T-LIST-07; FR-015, FR-016, FS-DQ-05, FS-ADM-01): the Teams choices as the signed-in user, on the started system.
// A user turns Teams off for a kind and the next notification of that kind is not sent; turning off risk escalation is refused with its
// reason and nothing is saved; a muted reminder still appears in the list; an administrator default applies to a user with no choice.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { notificationSchemaErrors } from "../support/notification-contract";
import { raiseReminder, resetJobWorld, rowOf, runSendJob, sendsToTeams, startJobWorld } from "../support/notification-job-world";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startJobWorld(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(async () => { await resetJobWorld(system); });

const CHOICES = "/api/v1/me/notification-choices";
const KINDS = ["commitment-reminder", "position-submitted", "position-approved", "position-returned", "risk-escalated", "owner-changed"];
const save = async (user: string, body: unknown) =>
  callBackend(system, await system.tokenFor(user), "PUT", CHOICES, { body, headers: { "idempotency-key": randomUUID() } });
const read = async (user: string) => callBackend(system, await system.tokenFor(user), "GET", CHOICES);

describe("T-LIST-04 a user turns Teams off per kind and the next notification respects it", () => {
  it("fr_015 the choices are six, in order, risk escalation fixed on, and match the contract", async () => {
    const { recipient } = await raiseReminder(system);
    const reply = await read(recipient);
    expect(reply.status, reply.text).toBe(200);
    expect(notificationSchemaErrors("ChannelChoices", reply.body)).toEqual([]);
    expect(reply.body.choices.map((choice: { kind: string }) => choice.kind)).toEqual(KINDS);
    expect(reply.body.choices.find((choice: { kind: string }) => choice.kind === "risk-escalated")).toEqual({ kind: "risk-escalated", teams: true, source: "fixed" });
    expect(reply.body.choices.filter((choice: { source: string }) => choice.source === "default")).toHaveLength(5);
  });

  it("fr_015 after Teams is turned off for reminders the next reminder is held back as muted and no message is sent, and the entry is still listed", async () => {
    const raised = await raiseReminder(system);
    const saved = await save(raised.recipient, { choices: [{ kind: "commitment-reminder", teams: false }] });
    expect(saved.status, saved.text).toBe(200);
    expect(notificationSchemaErrors("ChannelChoices", saved.body)).toEqual([]);
    expect(saved.body.choices[0]).toEqual({ kind: "commitment-reminder", teams: false, source: "own" });

    await runSendJob(system);
    expect(rowOf(system, raised.id)).toMatchObject({ srih_teamsstate: "not-sent", srih_notsentreason: "muted" });
    expect(sendsToTeams(system)).toHaveLength(0);

    // T-LIST-06: a muted reminder is still in the list.
    const list = await callBackend(system, await system.tokenFor(raised.recipient), "GET", "/api/v1/notifications");
    expect(list.body.items.map((item: { notificationId: string }) => item.notificationId)).toContain(raised.id);
  });

  it("fr_015 saving again changes the one row, so a choice turned back on is sent for the next reminder", async () => {
    const first = await raiseReminder(system);
    await save(first.recipient, { choices: [{ kind: "commitment-reminder", teams: false }] });
    await save(first.recipient, { choices: [{ kind: "commitment-reminder", teams: true }] });
    const again = await read(first.recipient);
    expect(again.body.choices[0]).toEqual({ kind: "commitment-reminder", teams: true, source: "own" });
    const rows = system.records.readRows("srih_notificationchoices").filter((row) => String(row.srih_user).toLowerCase() === first.recipient.toLowerCase());
    expect(rows).toHaveLength(1);
  });
});

describe("T-LIST-05 turning off risk escalation is refused with the reason", () => {
  it("fr_015 sc_006 a body naming risk-escalated is 400 on field kind with risk_escalation_fixed, and nothing is saved", async () => {
    const { recipient } = await raiseReminder(system);
    for (const teams of [false, true]) {
      const reply = await save(recipient, { choices: [{ kind: "commitment-reminder", teams: false }, { kind: "risk-escalated", teams }] });
      expect(reply.status, reply.text).toBe(400);
      expect(reply.body.field).toBe("kind");
      expect(reply.body.detail).toContain("risk_escalation_fixed");
    }
    const after = await read(recipient);
    expect(after.body.choices.every((choice: { source: string }) => choice.source !== "own")).toBe(true);
  });

  it("fr_015 other faults name their field: no choices, six choices, a repeated kind, an extra property, a non-boolean", async () => {
    const { recipient } = await raiseReminder(system);
    const bodies: Array<[unknown, string]> = [
      [{ choices: [] }, "choices"],
      [{ choices: KINDS.map((kind) => ({ kind, teams: true })) }, "choices"],
      [{ choices: [{ kind: "owner-changed", teams: true }, { kind: "owner-changed", teams: false }] }, "kind"],
      [{ choices: [{ kind: "owner-changed", teams: true, extra: 1 }] }, "choices"],
      [{ choices: [{ kind: "owner-changed", teams: "yes" }] }, "choices"],
      [{ choices: [{ kind: "no-such-kind", teams: true }] }, "kind"],
      [{ choices: [{ kind: "owner-changed", teams: true }], user: randomUUID() }, "choices"],
    ];
    for (const [body, field] of bodies) {
      const reply = await save(recipient, body);
      expect(reply.status, JSON.stringify(body)).toBe(400);
      expect(reply.body.field, JSON.stringify(body)).toBe(field);
    }
  });

  it("fr_015 a save with no Idempotency-Key is 400 naming the header; a body over the limit is 413", async () => {
    const { recipient } = await raiseReminder(system);
    const token = await system.tokenFor(recipient);
    const noKey = await callBackend(system, token, "PUT", CHOICES, { body: { choices: [{ kind: "owner-changed", teams: true }] } });
    expect(noKey.status).toBe(400);
    expect(noKey.body.field).toBe("Idempotency-Key");
    const big = await callBackend(system, token, "PUT", CHOICES, { rawBody: JSON.stringify({ choices: [], pad: "x".repeat(5_000) }), headers: { "idempotency-key": randomUUID() } });
    expect(big.status).toBe(413);
  });
});

describe("T-LIST-07 an administrator default applies to a user with no choice of their own", () => {
  it("fr_016 fs_adm_01 when the default for commitment reminders is none, the user sees Teams off with source default", async () => {
    const raised = await raiseReminder(system);
    const row = system.records.readRows("srih_settings").find((setting) => setting.srih_key === "notification.default.commitmentDue")!;
    system.records.changeRow("srih_settings", String(row.srih_settingid), { srih_value: "none" });
    const reply = await read(raised.recipient);
    expect(reply.body.choices[0]).toEqual({ kind: "commitment-reminder", teams: false, source: "default" });
  });
});
