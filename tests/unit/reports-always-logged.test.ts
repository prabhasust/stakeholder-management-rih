// F-027 T004 (CR-F027-03; FR-014, FS-ACC-08): a read made with `alwaysLogged: true` writes its access-log entry even
// when it returns no row, so a report request that finds nothing is still on the record. A read without the flag
// (every existing caller) behaves as before: a general, unfenced, plain reply is not logged.
import { describe, expect, it } from "vitest";
import { logReturnedRows, type ReturnedRows } from "../../services/bff/src/access/access-logging-steps";
import type { AccessRequest } from "../../services/bff/src/access/access-request";
import type { AccessLogEntryInput } from "../../services/bff/src/access/access-log";
import type { AccessSettings, UserAccess } from "../../packages/access-model";
import { validSettingRows } from "../support/access-settings-fixtures";

const USER_ID = "0e5a1000-0000-5000-8000-00000000d001";
const user: UserAccess = {
  hubUserId: USER_ID, roles: ["executive"], scopes: ["network", "retail-facing"],
  clearance: { network: "general", "retail-facing": "general" }, holdsColumnProfile: false, hubWideClearance: "general", hiddenFields: [],
};

/** A request whose access log keeps what it is asked to write, so the test can read the entries. */
function requestWithLog(): { request: AccessRequest; entries: AccessLogEntryInput[] } {
  const entries: AccessLogEntryInput[] = [];
  const request = {
    caller: { objectId: USER_ID, tokenGroups: [], requestId: "req-f027-1", signedInUser: {} },
    store: {},
    settings: validSettingRows() as unknown as AccessSettings,
    user,
    dependencies: {
      accessLog: {
        write: async (entry: AccessLogEntryInput) => { entries.push(entry); return { written: true, parts: [{ partNumber: 1, logEntryId: "entry-1" }] }; },
        hold: () => ({ held: true }),
      },
      diagnostics: { record: () => undefined },
      sendEvents: async () => undefined,
    },
  } as unknown as AccessRequest;
  return { request, entries };
}

const emptyRead = (extra: Partial<ReturnedRows>): ReturnedRows => ({ operation: "list", action: "read", user, table: "interaction", rows: [], ...extra });

describe("CR-F027-03 ReturnedRows.alwaysLogged (T-LOG-01, T-LOG-02 parts)", () => {
  it("fr_014 a read with alwaysLogged writes one entry although it returned 0 rows", async () => {
    const { request, entries } = requestWithLog();
    expect(await logReturnedRows(request, emptyRead({ alwaysLogged: true }))).toBeUndefined();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ action: "read", outcome: "allowed", recordCount: 0, recordIds: [], requestId: "req-f027-1" });
    expect(entries[0].recordTable).toBeTruthy();
  });

  it("fr_014 the same read with the flag unset, or false, writes nothing, as before", async () => {
    const { request, entries } = requestWithLog();
    await logReturnedRows(request, emptyRead({}));
    await logReturnedRows(request, emptyRead({ alwaysLogged: false }));
    expect(entries).toEqual([]);
  });
});
