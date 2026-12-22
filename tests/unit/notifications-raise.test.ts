// F-032 T027 (FR-003, FR-005, FR-009, FR-010, FR-043): `notificationRowsFor`, the one builder of event-driven notification
// rows. Expected values are the data model's (sections 2 and 4), not the code's: a recipient who is not a hub user, or who
// may not open the record, is left out and only counted; a person named twice gets one row; Teams is allowed by the one
// rule (restricted and ring-fenced records are not); an unreadable hub-user list refuses every recipient; and a row holds
// references only.
import { describe, expect, it } from "vitest";
import { notificationRowId } from "../../packages/notification-rules/event-keys";
import { notificationRowsFor, type RaiseDependencies, type RaiseEvent } from "../../services/bff/src/notifications/raise";

const CAUSER = "00000000-0000-4000-8000-00000000f321";
const APPROVER = "00000000-0000-4000-8000-00000000f322";
const AUTHOR = "00000000-0000-4000-8000-00000000f323";
const OUTSIDER = "00000000-0000-4000-8000-00000000f324";
const NOT_A_HUB_USER = "00000000-0000-4000-8000-00000000f325";
const POSITION = "00000000-0000-4000-8000-00000000f326";

const event = (recipients: string[]): RaiseEvent => ({
  kind: "position-submitted", eventKey: `position:${POSITION}:v1:submitted:1`, recordTable: "position", record: POSITION,
  recipients, raisedOn: "2026-12-18T01:00:00.000Z",
});

/** Dependencies where everyone is a hub user who may open the record, except as each test says. */
function dependencies(changes: Partial<RaiseDependencies> = {}): RaiseDependencies {
  return {
    isHubUser: async (id) => id !== NOT_A_HUB_USER,
    mayOpen: (id) => id !== OUTSIDER,
    recordClass: { scope: "network", sensitivity: "general" },
    ringFencedScopes: ["retail-facing"],
    ...changes,
  };
}

describe("T027 notificationRowsFor leaves out and counts, never names", () => {
  it("fr_009 a recipient who is not a hub user is left out and counted; the result never holds their id", async () => {
    const result = await notificationRowsFor(event([APPROVER, NOT_A_HUB_USER]), CAUSER, dependencies());
    expect(result.rows.map((row) => row.fields.recipient)).toEqual([APPROVER]);
    expect(result.notNotifiedCount).toBe(1);
    expect(JSON.stringify(result)).not.toContain(NOT_A_HUB_USER);
  });

  it("fr_010 a recipient who may not open the record is left out and counted; the result never holds their id", async () => {
    const result = await notificationRowsFor(event([APPROVER, OUTSIDER]), CAUSER, dependencies());
    expect(result.rows.map((row) => row.fields.recipient)).toEqual([APPROVER]);
    expect(result.notNotifiedCount).toBe(1);
    expect(JSON.stringify(result)).not.toContain(OUTSIDER);
  });

  it("fr_005 a person named twice gets one row and is counted once if left out", async () => {
    const twice = await notificationRowsFor(event([AUTHOR, AUTHOR, APPROVER]), CAUSER, dependencies());
    expect(twice.rows.map((row) => row.fields.recipient)).toEqual([AUTHOR, APPROVER]);
    const leftOutTwice = await notificationRowsFor(event([OUTSIDER, OUTSIDER]), CAUSER, dependencies());
    expect(leftOutTwice).toEqual({ rows: [], notNotifiedCount: 1 });
  });

  it("fr_043 nobody to tell gives no rows and a count of nothing", async () => {
    expect(await notificationRowsFor(event([]), CAUSER, dependencies())).toEqual({ rows: [], notNotifiedCount: 0 });
  });
});

describe("T027 notificationRowsFor works out whether Teams may be told, and fails closed", () => {
  it("fr_010 a general record in a scope that is not ring-fenced gives yes; a sensitive one too", async () => {
    for (const sensitivity of ["general", "sensitive"]) {
      const result = await notificationRowsFor(event([APPROVER]), CAUSER, dependencies({ recordClass: { scope: "network", sensitivity } }));
      expect(result.rows.map((row) => row.teamsAllowed), sensitivity).toEqual(["yes"]);
    }
  });

  it("nfr_rf_01 a restricted record, and a record in a ring-fenced scope, give no", async () => {
    const restricted = await notificationRowsFor(event([APPROVER]), CAUSER, dependencies({ recordClass: { scope: "network", sensitivity: "restricted" } }));
    expect(restricted.rows.map((row) => row.teamsAllowed)).toEqual(["no"]);
    const fenced = await notificationRowsFor(event([APPROVER]), CAUSER, dependencies({ recordClass: { scope: "retail-facing", sensitivity: "general" } }));
    expect(fenced.rows.map((row) => row.teamsAllowed)).toEqual(["no"]);
  });

  it("nfr_rf_01 an unreadable ring-fenced setting gives no for every row", async () => {
    const result = await notificationRowsFor(event([APPROVER, AUTHOR]), CAUSER, dependencies({ ringFencedScopes: null }));
    expect(result.rows.map((row) => row.teamsAllowed)).toEqual(["no", "no"]);
  });

  it("fr_009 an unreadable hub-user list refuses every recipient: no rows, all counted", async () => {
    const unreadable = dependencies({ isHubUser: async () => { throw new Error("the list could not be read"); } });
    expect(await notificationRowsFor(event([APPROVER, AUTHOR, AUTHOR]), CAUSER, unreadable)).toEqual({ rows: [], notNotifiedCount: 2 });
  });
});

describe("T027 a row holds references only", () => {
  it("fr_043 each row is the once-only id, the listed fields and nothing else; the store, not the caller, sets teamsAllowed", async () => {
    const [row] = (await notificationRowsFor(event([APPROVER]), CAUSER, dependencies())).rows;
    expect(row.id).toBe(notificationRowId(event([APPROVER]).eventKey, APPROVER));
    expect(row.fields).toEqual({
      eventKey: event([APPROVER]).eventKey, kind: "position-submitted", recordTable: "position", record: POSITION, recipient: APPROVER,
      raisedBy: CAUSER, raisedOn: "2026-12-18T01:00:00.000Z", teamsState: "pending",
    });
    expect("teamsAllowed" in row.fields).toBe(false);
    expect(Object.keys(row.fields).filter((name) => /title|name|comment|description|due|rating|level|value/i.test(name))).toEqual([]);
  });
});
