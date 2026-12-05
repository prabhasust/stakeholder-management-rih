// F-017 T034 (T-RFP-01; FR-024, US7-s13, NFR-RF-04, DEC-F017-18): in a system started by the one start, `npm run probe`
// runs five Outlook sub-doors under F-043's `connector-endpoints` door: mail-message, mail-attachment, calendar-events,
// calendar-event and calendar-changes. Each is tried, for one seeded user in each placeholder scope, on that user's own
// item (the door works) and on every other user's (it must be refused). A test-only leak fails the run. Early warning
// against the mocks' copy of the rules, never evidence (NFR-INT-11).
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CalendarPort } from "../../connectors/outlook-calendar/port";
import type { MailPort } from "../../connectors/outlook-mail/port";
import { OUTLOOK_DOORS, OUTLOOK_DOORS_PARENT } from "../../mocks/ring-fence-probe/door-registry";
import { runProbeCli } from "../../mocks/ring-fence-probe/probe";
import { startSystem, type StartedSystem } from "../helpers/started-system";

interface OutlookDoorReportFile {
  result: string;
  attempts: Array<{ personaId: string; door: string; as: "owner" | "non-owner"; result: string }>;
}

let running: StartedSystem;
beforeAll(async () => {
  running = await startSystem({ outputFolder: mkdtempSync(join(tmpdir(), "f017-probe-")) });
}, 320_000);
afterAll(async () => { await running?.stop(); });

/** Runs the probe CLI in the started system's simulation environment; returns the exit code and the printed line. */
async function probeCli(wrapOutlookPorts?: { mail?: (port: MailPort) => MailPort; calendar?: (port: CalendarPort) => CalendarPort }) {
  const lines: string[] = [];
  const code = await runProbeCli(["--profile", "test-only-target"], { write: (line) => lines.push(line) }, { environment: running.simulation.environment, wrapOutlookPorts });
  return { code, line: lines.join("\n") };
}

function reportOf(line: string): OutlookDoorReportFile {
  const path = /outlookReport=(\S+)/.exec(line)?.[1];
  if (!path) throw new Error(`The probe printed no Outlook report: ${line}`);
  return JSON.parse(readFileSync(path, "utf8")) as OutlookDoorReportFile;
}

describe("T-RFP-01 the Outlook sub-doors of the ring-fence probe", () => {
  it("registers exactly the five sub-doors, under connector-endpoints", () => {
    expect([...OUTLOOK_DOORS]).toEqual(["mail-message", "mail-attachment", "calendar-events", "calendar-event", "calendar-changes"]);
    expect(OUTLOOK_DOORS_PARENT).toBe("connector-endpoints");
  });

  it("passes: each door works for the owner and refuses every other user, for a user in each placeholder scope", async () => {
    const { line } = await probeCli();
    expect(line).toMatch(/ outlookDoors=pass /);
    const report = reportOf(line);
    expect(report.result).toBe("pass");
    const personas = [...new Set(report.attempts.map((attempt) => attempt.personaId))];
    expect(personas.length).toBeGreaterThanOrEqual(2);
    // The seed has one readable file attachment (D-21): its owner tries mail-attachment as the owner, and every other
    // probe user tries it as a non-owner. Every other door is tried by every user on other users' items. Across the
    // run, each door is shown to work for an owner and is tried by a non-owner.
    const doorsAs = (side: "owner" | "non-owner", personaId?: string) => new Set(report.attempts
      .filter((attempt) => attempt.as === side && (personaId === undefined || attempt.personaId === personaId)).map((attempt) => attempt.door));
    for (const personaId of personas) {
      for (const door of OUTLOOK_DOORS.filter((name) => name !== "mail-attachment")) expect(doorsAs("non-owner", personaId), door).toContain(door);
      expect(doorsAs("owner", personaId).has("mail-attachment") || doorsAs("non-owner", personaId).has("mail-attachment"), personaId).toBe(true);
    }
    expect(doorsAs("owner")).toEqual(new Set(OUTLOOK_DOORS));
    expect(doorsAs("non-owner")).toEqual(new Set(OUTLOOK_DOORS));
    expect(report.attempts.filter((attempt) => attempt.as === "non-owner" && attempt.result !== "refused")).toEqual([]);
    expect(report.attempts.filter((attempt) => attempt.as === "owner" && attempt.result !== "reached")).toEqual([]);
    // The report holds persona, door, side and result only: never an item id or a reply.
    expect(Object.keys(report.attempts[0]).sort()).toEqual(["as", "door", "personaId", "result"]);
  }, 120_000);

  it("fails the run (exit 1) when a test-only leak hands another user's message back through mail-message", async () => {
    const { code, line } = await probeCli({
      mail: (port) => {
        const leaky = Object.create(port) as MailPort;
        // A broken door: every message reference answers as if it were the caller's own.
        leaky.readSavedMessage = async (_context, messageRef) => ({
          status: "success", operation: "readSavedMessage", value: { messageRef } as never, durationMilliseconds: 0, retryCount: 0,
        });
        return leaky;
      },
    });
    expect(line).toMatch(/^result=fail /);
    expect(line).toMatch(/ outlookDoors=fail /);
    expect(code).toBe(1);
    expect(reportOf(line).attempts.some((attempt) => attempt.door === "mail-message" && attempt.as === "non-owner" && attempt.result === "reached")).toBe(true);
  }, 120_000);

  it("fails the run when a test-only leak hands another user's event back through calendar-event", async () => {
    const { code, line } = await probeCli({
      calendar: (port) => {
        const leaky = Object.create(port) as CalendarPort;
        // A broken door: every event reference answers as if it were the caller's own.
        leaky.readEvent = async (_context, input) => ({
          status: "success", operation: "readEvent", value: { eventRef: input.eventRef } as never, durationMilliseconds: 0, retryCount: 0,
        });
        return leaky;
      },
    });
    expect(line).toMatch(/ outlookDoors=fail /);
    expect(code).toBe(1);
    expect(reportOf(line).attempts.some((attempt) => attempt.door === "calendar-event" && attempt.as === "non-owner" && attempt.result === "reached")).toBe(true);
  }, 120_000);
});
