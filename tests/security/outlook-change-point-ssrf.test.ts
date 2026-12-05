// F-017 T028 (T-CHG-03 security part; FR-009, FR-013, NFR-001): neither a change point, a cursor nor a link in a reply
// can send the user's token to another address. The connector rebuilds every address from its setting and follows a
// link only when it points under that setting. A listener on another loopback port stands for "another host".
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { EventWindow } from "../../connectors/outlook-calendar/port";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { ANCHOR, CAST_TO_HUB_USER, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";

const owner = CAST_TO_HUB_USER["EVO-001"];
const DAY = 24 * 60 * 60 * 1000;
const window: EventWindow = { start: new Date(ANCHOR.getTime() - 2 * DAY).toISOString(), end: new Date(ANCHOR.getTime() + 2 * DAY).toISOString() };
const otherWindow: EventWindow = { start: window.start, end: new Date(ANCHOR.getTime() + 3 * DAY).toISOString() };
const base64url = (value: unknown) => Buffer.from(JSON.stringify(value), "utf8").toString("base64url");

let harness: OutlookHarness;
let elsewhere: Server;
let elsewhereUrl = "";
let elsewhereHits = 0;

beforeAll(async () => {
  harness = await startOutlookHarness();
  const files = createLocalCertificate();
  elsewhere = createServer({ key: readFileSync(files.keyPath), cert: readFileSync(files.certificatePath) }, (_request, response) => {
    elsewhereHits += 1;
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ value: [] }));
  });
  await new Promise<void>((resolve) => elsewhere.listen(0, "127.0.0.1", resolve));
  elsewhereUrl = `https://127.0.0.1:${(elsewhere.address() as AddressInfo).port}/v1.0`;
});
afterAll(async () => {
  await harness.close();
  await new Promise<void>((resolve) => elsewhere.close(() => resolve()));
});

/** A reply from the mock with one link changed to point at the other listener. */
function replyWithLink(link: "@odata.nextLink" | "@odata.deltaLink", path: string) {
  return { status: 200, headers: { "content-type": "application/json" }, bytes: Buffer.alloc(0), body: { value: [], [link]: `${elsewhereUrl}${path}` } };
}

describe("T-CHG-03 (security part) no address but the configured one", () => {
  it("refuses a change point holding an address, and sends nothing anywhere", async () => {
    const before = harness.calendarLog().length;
    // An invented delta value (named, so the F-001 scan does not read it as a token).
    const inventedDelta = "abc";
    const tampered = base64url({ deltaToken: inventedDelta, window, url: `${elsewhereUrl}/me/calendarView/delta?$deltatoken=abc` });
    const result = await harness.calendarConnector.readChanges(harness.asOnCalendar(owner), { changePoint: tampered, optInState: "opted_in" });
    expect(result.status === "failure" && result.error).toMatchObject({ category: "bad_data", ruleId: "change_point_invalid" });
    expect(harness.calendarLog().length).toBe(before);
  });

  it("refuses a list cursor of another window", async () => {
    const first = await harness.calendarConnector.listEvents(harness.asOnCalendar(owner), { window, optInState: "opted_in", pageSize: 1 });
    expect(first.status).toBe("success");
    const cursor = first.status === "success" ? first.value.nextCursor : null;
    expect(cursor).not.toBeNull();
    const before = harness.calendarLog().length;
    const result = await harness.calendarConnector.listEvents(harness.asOnCalendar(owner), { window: otherWindow, optInState: "opted_in", cursor: cursor ?? undefined });
    expect(result.status === "failure" && result.error).toMatchObject({ category: "bad_data", fieldName: "cursor" });
    expect(harness.calendarLog().length).toBe(before);
  });

  it.each([
    ["a list next link", "@odata.nextLink", "/me/calendarView?$skiptoken=abc"],
    ["a delta next link", "@odata.nextLink", "/me/calendarView/delta?$skiptoken=abc"],
    ["a delta link", "@odata.deltaLink", "/me/calendarView/delta?$deltatoken=abc"],
  ] as const)("refuses %s to another origin with bad_data", async (_name, link, path) => {
    harness.onSend = (request) => (request.path === path.split("?")[0] ? replyWithLink(link, path) : undefined);
    try {
      const result = path.includes("/delta")
        ? await harness.calendarConnector.readChanges(harness.asOnCalendar(owner), { window, changePoint: null, optInState: "opted_in" })
        : await harness.calendarConnector.listEvents(harness.asOnCalendar(owner), { window, optInState: "opted_in" });
      expect(result.status === "failure" && result.error.category).toBe("bad_data");
    } finally {
      harness.onSend = undefined;
    }
  });

  it("left the listener on the other port untouched", () => {
    expect(elsewhereHits).toBe(0);
  });
});
