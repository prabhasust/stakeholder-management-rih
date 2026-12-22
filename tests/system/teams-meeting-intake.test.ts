// F-032 T034 (T-MCK-19; FR-044, Story 8 scenario 19, TM-07): the scenario engine plays the sample `teams.meeting` step into the
// started Teams mock. The mock then holds a meeting with its transcript, hosted by the side the step says. The transcript is at or
// below `general` and passes the same item check as every other seed text, and the hub's connector reads none of it.
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { validatePackSafety } from "../../data/synthetic/validate-safety";
import { ScenarioRun } from "../../mocks/scenario-engine/run-controller";
import { parseScenarioText } from "../../mocks/scenario-engine/scenario-file";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import { outcomeOfReply } from "../../mocks/scenario-engine/event-player";
import type { EngineEvent } from "../../mocks/shared/engine-event";
import { handleEngineEvent } from "../../mocks/shared/engine-intake-registry";
import { instantClock, TODAY } from "../helpers/simulation-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callTeamsMock } from "../support/teams-mock-client";

const SAMPLE = "mocks/teams/scenarios/sample-teams-meeting.json";

let running: StartedSystem;
beforeAll(async () => {
  running = await startSystem({ outputFolder: mkdtempSync(join(tmpdir(), "f032-meeting-")), write: () => undefined });
}, 320_000);
afterAll(async () => { await running?.stop(); });

const intake = () => running.simulation.environment.manager.intakeRegistry;

function meetingEvent(host: "government" | "client", item: Partial<EngineEvent["items"][number]> = {}): EngineEvent {
  return {
    requestIdentifier: `f032-meeting-${host}`, scenarioRunId: "f032-started", stepIndex: 0, eventType: "teams.meeting",
    simulatedTime: new Date().toISOString(),
    people: [
      { role: "organiser", personId: "PERSON-001", address: "official.001@gov-sim.example" },
      { role: "attendee", personId: "PERSON-002", address: "sim.engager01@evo-sim.example" },
    ],
    items: [{
      itemId: "PACK-ITEM-003", dataClass: "general", scope: "network", sensitivity: "general", simulatedMarking: true,
      content: { title: "Synthetic working thread 3", body: "Procedural simulated working context." }, ...item,
    }],
    details: { host_side: host },
  };
}

async function play(event: EngineEvent) {
  const { runId } = running.teamsMock;
  const reply = await handleEngineEvent(intake(), { runId, systemId: "SYS-003", event });
  return outcomeOfReply({ status: reply.status, body: reply.body });
}

describe("T-MCK-19 the mock holds a meeting with its transcript, hosted by the side the step says", () => {
  it("is the target of `teams.meeting` for SYS-003 (the intake is registered)", () => {
    expect(intake().find(running.teamsMock.runId, "SYS-003", "teams.meeting")).toBeDefined();
  });

  it("holds a government-hosted and a client-hosted meeting, each with its transcript", async () => {
    const { mock, runId } = running.teamsMock;
    const before = mock.meetings(runId).length;
    expect(await play(meetingEvent("government"))).toEqual({ outcome: "played" });
    expect(await play(meetingEvent("client"))).toEqual({ outcome: "played" });
    const held = mock.meetings(runId).slice(before);
    expect(held.map((meeting) => meeting.host)).toEqual(["government", "client"]);
    for (const meeting of held) {
      expect(meeting.itemId).toBe("PACK-ITEM-003");
      expect(meeting.transcript).toContain("Procedural simulated working context.");
      expect(meeting.origin).toBe("scenario-engine");
    }
  });

  it("holds a transcript at or below general that passes the same safety check as the seed", async () => {
    const { mock, runId } = running.teamsMock;
    for (const meeting of mock.meetings(runId)) {
      expect(meeting.sensitivity).toBe("general");
      expect(meeting.dataClass).toBe("general");
      expect(validatePackSafety({ texts: [meeting.transcript] }).reasons).toEqual([]);
    }
  });

  it("refuses, and holds nothing, an item above general or a step that names no host side", async () => {
    const { mock, runId } = running.teamsMock;
    const before = mock.meetings(runId).length;
    expect(await play(meetingEvent("client", { sensitivity: "sensitive" }))).toEqual({ outcome: "target-refused", reason: "class-above-target" });
    expect(await play(meetingEvent("client", { dataClass: "sensitive" }))).toEqual({ outcome: "target-refused", reason: "class-above-target" });
    const noHost = { ...meetingEvent("client"), details: {} };
    expect(await play(noHost)).toEqual({ outcome: "target-refused", reason: "bad-payload" });
    expect(mock.meetings(runId)).toHaveLength(before);
  });

  it("plays the shipped sample scenario through the engine into the started mock: every step played, target SYS-003", async () => {
    expect(existsSync(SAMPLE)).toBe(true);
    const scenario = validateScenario(parseScenarioText(readFileSync(SAMPLE, "utf8")));
    const run = ScenarioRun.create(running.simulation.environment, "teams/sample-teams-meeting", scenario, {
      timingMode: "fast", targetProfile: "local", clock: instantClock(), today: TODAY,
    });
    await run.start();
    await run.whenFinished();
    const report = run.report();
    expect(report.result).toBe("pass");
    expect(report.events.map((event) => [event.outcome, event.target])).toEqual([["played", "SYS-003"], ["played", "SYS-003"]]);
  });
});

describe("the hub's connector reads none of it (TM-07)", () => {
  it("serves no read of a meeting or transcript: every such address is a 404 on the mock", async () => {
    const { baseUrl, certificatePem, token } = running.teamsMock;
    for (const path of ["/me/onlineMeetings", "/communications/onlineMeetings", "/users/00000000-0000-4000-8000-000000000001/onlineMeetings/transcripts"]) {
      expect((await callTeamsMock(baseUrl, certificatePem, { method: "GET", path, token })).status, path).toBe(404);
    }
  });

  it("has no meeting or transcript word in the connector's code", () => {
    const files = (directory: string): string[] => (existsSync(directory)
      ? readdirSync(directory, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? files(join(directory, entry.name)) : /\.ts$/.test(entry.name) ? [join(directory, entry.name)] : []))
      : []);
    for (const file of files("connectors/teams")) expect(readFileSync(file, "utf8"), file).not.toMatch(/transcript|onlineMeeting/i);
  });
});
