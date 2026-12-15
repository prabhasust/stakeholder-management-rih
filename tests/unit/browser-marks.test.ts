// @vitest-environment jsdom
// T004 (TS-19; FR-007, CR-F015-04 E, ADR-F015-02): the role lens choice is one session mark, `srih.roleLens`. It holds two
// role ids (or nothing for "Any") and nothing else, is read and written in this one place, and is gone at sign-out. A
// stored value that is not two uuid-or-null fields reads as "All contexts", so a changed mark can name nothing.
import { beforeEach, describe, expect, it } from "vitest";
import { clearSessionMarks, readRoleLensMark, writeRoleLensMark } from "../../apps/web/src/shared/shell/browser-marks";

const INTERNAL = "11111111-1111-4111-8111-111111111111";
const EXTERNAL = "22222222-2222-4222-8222-222222222222";
const ALL_CONTEXTS = { internalRole: null, externalRole: null };

beforeEach(() => { window.sessionStorage.clear(); });

describe("the srih.roleLens session mark", () => {
  it("reads back the two ids that were written", () => {
    writeRoleLensMark({ internalRole: INTERNAL, externalRole: EXTERNAL });
    expect(readRoleLensMark()).toEqual({ internalRole: INTERNAL, externalRole: EXTERNAL });
  });

  it("reads back a choice with one group left on Any", () => {
    writeRoleLensMark({ internalRole: null, externalRole: EXTERNAL });
    expect(readRoleLensMark()).toEqual({ internalRole: null, externalRole: EXTERNAL });
  });

  it("holds nothing at all once both groups are Any", () => {
    writeRoleLensMark({ internalRole: INTERNAL, externalRole: null });
    writeRoleLensMark(ALL_CONTEXTS);
    expect(window.sessionStorage.getItem("srih.roleLens")).toBeNull();
    expect(readRoleLensMark()).toEqual(ALL_CONTEXTS);
  });

  it("is removed at sign-out with the other session marks", () => {
    writeRoleLensMark({ internalRole: INTERNAL, externalRole: EXTERNAL });
    clearSessionMarks();
    expect(window.sessionStorage.getItem("srih.roleLens")).toBeNull();
    expect(readRoleLensMark()).toEqual(ALL_CONTEXTS);
  });

  it.each([
    ["not JSON", "{broken"],
    ["a name instead of ids", JSON.stringify({ internalRole: "Regulator", externalRole: null })],
    ["an id that is not a uuid", JSON.stringify({ internalRole: "123", externalRole: null })],
    ["an extra field", JSON.stringify({ internalRole: null, externalRole: null, name: "x" })],
    ["a missing field", JSON.stringify({ internalRole: INTERNAL })],
    ["an array", JSON.stringify([INTERNAL, EXTERNAL])],
  ])("reads %s as All contexts", (_label, stored) => {
    window.sessionStorage.setItem("srih.roleLens", stored);
    expect(readRoleLensMark()).toEqual(ALL_CONTEXTS);
  });
});
