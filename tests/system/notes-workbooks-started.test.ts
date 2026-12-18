// F-033 T029 (TS-34 start part, TS-02 parts part; FR-046, NFR-004, SIM-MCK-14, US6-s1, SC-010): the notes mock and the
// workbooks mock start with every other part through the one start, with no network beyond loopback, ready within
// five minutes. The started system lists the parts `onenote-notes` and `excel-workbooks` and no generic part for their
// seeds, and both seeds are loaded at the current pack version.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callMock } from "../support/outlook-mock-client";
import { readJson, type OutlookSeed, type SeedRecord } from "../support/outlook-seed-files";

const FIVE_MINUTES_SECONDS = 300;
const notesSeed = readJson<OutlookSeed>("data/synthetic/seeds/sys-005.json");
const workbooksSeed = readJson<OutlookSeed>("data/synthetic/seeds/sys-022.json");
const notesOwner = (notesSeed.records.find((record) => record.itemId === "NOTE-001") as SeedRecord).ownerUserId;
const master = workbooksSeed.records.find((record) => record.itemId === "WB-SE-MASTER") as SeedRecord;

let running: StartedSystem;
beforeAll(async () => {
  running = await startSystem({ outputFolder: mkdtempSync(join(tmpdir(), "f033-start-")) });
}, 320_000);
afterAll(async () => { await running?.stop(); });

describe("both mocks start with every other part (TS-34 start part, TS-02 parts part)", () => {
  it("lists onenote-notes and excel-workbooks, ready within 300 s, and no generic mock-SYS-005 or mock-SYS-022 part", () => {
    expect(running.partNames).toContain("onenote-notes");
    expect(running.partNames).toContain("excel-workbooks");
    expect(running.partNames).not.toContain("mock-SYS-005");
    expect(running.partNames).not.toContain("mock-SYS-022");
    expect(running.readySeconds).toBeLessThanOrEqual(FIVE_MINUTES_SECONDS);
    expect(running.addresses["onenote-notes"]).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
    expect(running.addresses["excel-workbooks"]).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
  });

  it("starts the two parts after outlook-calendar, in the order the specification gives", () => {
    const order = running.partNames;
    expect(order.indexOf("onenote-notes")).toBeGreaterThan(order.indexOf("outlook-calendar"));
    expect(order.indexOf("excel-workbooks")).toBeGreaterThan(order.indexOf("onenote-notes"));
  });

  it("loads both seeds at the new pack version, and answers a call from a seeded user with the run token", async () => {
    const { notes, workbooks } = running.notesWorkbooks;
    expect(notes.mock.seedSummary(notes.runId)?.packVersion).toBe(notesSeed.packVersion);
    expect(workbooks.mock.seedSummary(workbooks.runId)?.packVersion).toBe(workbooksSeed.packVersion);
    const certificate = running.certificate.toString("utf8");
    const page = await callMock(notes.baseUrl, certificate, {
      path: `/me/onenote/pages/${String((notesSeed.records.find((record) => record.itemId === "NOTE-001") as SeedRecord).realInterfaceForm.id)}/content`,
      token: notes.tokens[notesOwner],
    });
    expect(page.status).toBe(200);
    const file = await callMock(workbooks.baseUrl, certificate, { path: `/me/drive/root:/${encodeURI(String(master.mockSeedForm.workbookPath))}`, token: workbooks.tokens[master.ownerUserId] });
    expect(file.status).toBe(200);
  });
});
