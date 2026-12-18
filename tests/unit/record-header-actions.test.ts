// F-035 T045 (TS-24 registry part; FR-006, FR-012, FR-015, SC-010; CR-F035-04): the record-header action registry and the tab
// order. A feature adds an action to a record page's header without the page importing the feature, so the actions come out in
// the order they were registered, after the page's own; the "Activity" tab sits after "Timeline". No file of the register or the
// commitments feature imports from `features/activity` (the dependency runs the other way, FR-006).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { orderRecordTabs, RECORD_TAB_ORDER } from "../../apps/web/src/shared/records/record-page-slots";
import { recordHeaderActionsOf, registerRecordHeaderAction } from "../../apps/web/src/shared/records/record-header-actions";

const undo: Array<() => void> = [];
afterEach(() => { while (undo.length > 0) undo.pop()!(); });

describe("record header actions", () => {
  it("fr_012 nothing registered gives no action, so a page looks as it did", () => {
    expect(recordHeaderActionsOf("person")).toEqual([]);
  });

  it("fr_012 actions come back in registration order, for their own table only", () => {
    undo.push(registerRecordHeaderAction("person", { id: "follow", render: () => "Follow" }));
    undo.push(registerRecordHeaderAction("person", { id: "mention", render: () => "Mention a colleague" }));
    undo.push(registerRecordHeaderAction("commitment", { id: "mention", render: () => "Mention a colleague" }));
    expect(recordHeaderActionsOf("person").map((action) => action.id)).toEqual(["follow", "mention"]);
    expect(recordHeaderActionsOf("commitment").map((action) => action.id)).toEqual(["mention"]);
    expect(recordHeaderActionsOf("organisation")).toEqual([]);
  });

  it("fr_012 the way back removes only that action; registering the same id twice keeps one, in its first place", () => {
    const first = registerRecordHeaderAction("person", { id: "follow", render: () => "Follow" });
    undo.push(registerRecordHeaderAction("person", { id: "mention", render: () => "Mention a colleague" }));
    const second = registerRecordHeaderAction("person", { id: "follow", render: () => "Follow again" });
    expect(recordHeaderActionsOf("person").map((action) => action.id)).toEqual(["follow", "mention"]);
    expect(recordHeaderActionsOf("person")[0].render({ id: "x" })).toBe("Follow again");
    // The first way back is stale (its action was replaced), so it removes nothing; the second removes the current one.
    first();
    expect(recordHeaderActionsOf("person").map((action) => action.id)).toEqual(["follow", "mention"]);
    second();
    expect(recordHeaderActionsOf("person").map((action) => action.id)).toEqual(["mention"]);
  });

  it("fr_006 the Activity tab comes after Timeline", () => {
    expect(RECORD_TAB_ORDER.indexOf("activity" as never)).toBe(RECORD_TAB_ORDER.indexOf("timeline") + 1);
    const tabs = orderRecordTabs([{ id: "activity" }, { id: "documents" }, { id: "timeline" }, { id: "summary" }]);
    expect(tabs.map((tab) => tab.id)).toEqual(["summary", "timeline", "activity", "documents"]);
  });
});

const sourceFilesUnder = (directory: string): string[] =>
  readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? sourceFilesUnder(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });

describe("the dependency runs one way", () => {
  it("fr_006 no file of the register or the commitments feature imports from features/activity", () => {
    const files = [...sourceFilesUnder("apps/web/src/features/register"), ...sourceFilesUnder("apps/web/src/features/commitments")];
    expect(files.length).toBeGreaterThan(10);
    const offenders = files.filter((file) => /from\s+["'][^"']*features\/activity|from\s+["']\.\.\/activity/.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
