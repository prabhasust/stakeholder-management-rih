// F-025 T010 (TS-39; FR-010, FR-014, FR-021; CR-F025-07): the settings-change function is shared, not copied. F-023's
// risk settings door moved it into `services/bff/src/api/setting-change.ts` so F-025's three settings doors
// (`relationships.priorityWeights`, `relationships.attentionStatuses`, `stale.days`) change a setting the same way:
// If-Match is the row's version or `new` when there is no row yet, a stale version is a conflict (412), and F-006's
// decision on the setting row (the hub administrator alone) comes first.
//
// ASSUMPTION (T010): the whole function can only be driven through a door with a started system; F-025's doors are
// built by T068 (their 412, `new` and 403 cases are T063), and F-023's are unchanged and run by `tests/system/risk-settings`.
// This file proves what is provable before then: the version rule as a function, and that no door keeps its own copy.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { StoredRecord } from "../../connectors/record-store/port";
import { changeSetting, isStaleSettingVersion, SETTING_NO_ROW_YET } from "../../services/bff/src/api/setting-change";

const row = (version: string): StoredRecord => ({ id: "00000000-0000-4000-8000-0000000000a1", version } as unknown as StoredRecord);

describe("TS-39 the version a settings change sends", () => {
  it("fr_010 `new` is current only when there is no row yet, and any other version is stale then", () => {
    expect(SETTING_NO_ROW_YET).toBe("new");
    expect(isStaleSettingVersion("new", undefined)).toBe(false);
    expect(isStaleSettingVersion("7", undefined)).toBe(true);
  });

  it("fr_010 the row's own version is current, an older one is stale, and `new` is stale once a row exists", () => {
    expect(isStaleSettingVersion("7", row("7"))).toBe(false);
    expect(isStaleSettingVersion("6", row("7"))).toBe(true);
    expect(isStaleSettingVersion("new", row("7"))).toBe(true);
  });

  it("fr_014 the shared module exports the change function the doors call", () => {
    expect(typeof changeSetting).toBe("function");
  });
});

describe("TS-39 no door keeps its own copy (CR-F025-07)", () => {
  const riskDoor = readFileSync("services/bff/src/api/risk-settings-doors.ts", "utf8");

  it("fr_021 F-023's risk settings door imports the shared function and declares none of its own", () => {
    expect(riskDoor).toMatch(/from "\.\/setting-change"/);
    expect(riskDoor).not.toMatch(/function changeSetting\b/);
    expect(riskDoor).not.toMatch(/const NO_ROW_YET\b/);
  });
});
