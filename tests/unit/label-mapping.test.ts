// The label rules (T087; TS-LBL-01, TS-LBL-03; FR-018, FR-020, FS-ACC-04, NFR-DAT-03, US3-2, US3-4).
// Decisions 2, 5 and 6 of convergence feedback 1: the sensitivity and retention label lists are settings a person fills,
// the three levels map one to one to three labels, and the hub never applies a retention label that is not on its list
// (a label that declares a record is not on it).
import { describe, expect, it } from "vitest";
import {
  assertLabelChangeAllowed,
  isLowering,
  LabelRefused,
  levelOfSensitivityLabel,
  sensitivityLabelForLevel,
} from "../../packages/security-domain/src/labels/label-mapping";
import { DEFAULT_MONTHLY_LABEL_CALL_CAP, SecuritySettingsError } from "../../packages/security-domain/src/settings";
import { loadSimulationSettings, loadWithLabels } from "../support/simulation-settings";

// Convergence feedback 2, decision 4: the labels load through SecuritySettings, the one reader.
const loadLabelSettings = loadWithLabels;
const LabelSettingsError = SecuritySettingsError;
type LabelSettingsError = SecuritySettingsError;

const valid = {
  sensitivityLabels: [
    { id: "label-general", name: "General", level: "general" },
    { id: "label-sensitive", name: "Sensitive", level: "sensitive" },
    { id: "label-restricted", name: "Restricted", level: "restricted" },
  ],
  retentionLabels: [{ id: "retention-a", displayName: "retention-a" }],
};

function fieldRefused(raw: unknown): string {
  try {
    loadLabelSettings(raw);
  } catch (error) {
    expect(error).toBeInstanceOf(LabelSettingsError);
    return (error as LabelSettingsError).field;
  }
  throw new Error("expected the label settings to be refused");
}

describe("TS-LBL-01 FR-018: sensitivity labels map one to one to the three levels, and the mapping is a setting", () => {
  const settings = loadLabelSettings(valid);

  it("gives each level its label and each label its level", () => {
    expect(sensitivityLabelForLevel(settings, "general")).toBe("label-general");
    expect(sensitivityLabelForLevel(settings, "sensitive")).toBe("label-sensitive");
    expect(sensitivityLabelForLevel(settings, "restricted")).toBe("label-restricted");
    expect(levelOfSensitivityLabel(settings, "label-sensitive")).toBe("sensitive");
    expect(levelOfSensitivityLabel(settings, "label-unknown")).toBeUndefined();
  });

  it("refuses a setting that does not name exactly one label for each level", () => {
    expect(fieldRefused({ ...valid, sensitivityLabels: valid.sensitivityLabels.slice(0, 2) })).toBe("sensitivityLabels");
    const twoGeneral = [valid.sensitivityLabels[0], { ...valid.sensitivityLabels[1], level: "general" }, valid.sensitivityLabels[2]];
    expect(fieldRefused({ ...valid, sensitivityLabels: twoGeneral })).toBe("sensitivityLabels");
    const sameId = valid.sensitivityLabels.map((label) => ({ ...label, id: "label-general" }));
    expect(fieldRefused({ ...valid, sensitivityLabels: sameId })).toBe("sensitivityLabels[1].id");
    expect(fieldRefused({ ...valid, sensitivityLabels: "labels" })).toBe("sensitivityLabels");
    expect(fieldRefused({ ...valid, sensitivityLabels: [{ id: "a", name: "A", level: "secret" }, ...valid.sensitivityLabels] })).toBe("sensitivityLabels[0].level");
  });

  it("holds the label lists as settings: a changed file gives a changed mapping, with no code change", () => {
    const swapped = loadLabelSettings({
      ...valid,
      sensitivityLabels: [
        { id: "other-general", name: "General", level: "general" },
        { id: "other-sensitive", name: "Sensitive", level: "sensitive" },
        { id: "other-restricted", name: "Restricted", level: "restricted" },
      ],
    });
    expect(sensitivityLabelForLevel(swapped, "restricted")).toBe("other-restricted");
  });

  it("the simulation settings file loads and uses the placeholder ids", () => {
    const loaded = loadSimulationSettings();
    expect(sensitivityLabelForLevel(loaded, "general")).toBe("placeholder-label-general");
    expect(sensitivityLabelForLevel(loaded, "sensitive")).toBe("placeholder-label-sensitive");
    expect(sensitivityLabelForLevel(loaded, "restricted")).toBe("placeholder-label-restricted");
    expect(loaded.retentionLabels.map((label) => label.displayName)).toEqual(["placeholder-retention-a"]);
  });
});

describe("TS-LBL-01 FR-020: the retention labels are a setting, and the call cap is one", () => {
  it("lists the retention labels it was given", () => {
    expect(loadLabelSettings(valid).retentionLabels).toEqual([{ id: "retention-a", displayName: "retention-a" }]);
  });

  it("decision 5: a retention label the file marks as declaring a record is refused when the settings load", () => {
    const withRecordLabel = { ...valid, retentionLabels: [{ id: "retention-r", displayName: "retention-r", declaresRecord: true }] };
    expect(fieldRefused(withRecordLabel)).toBe("retentionLabels[0].declaresRecord");
  });

  it("decision 4: the monthly call cap is a positive whole number, and has a default when none is given", () => {
    expect(loadLabelSettings(valid).monthlyLabelCallCap).toBe(DEFAULT_MONTHLY_LABEL_CALL_CAP);
    expect(loadLabelSettings({ ...valid, monthlyLabelCallCap: 50 }).monthlyLabelCallCap).toBe(50);
    expect(fieldRefused({ ...valid, monthlyLabelCallCap: 0 })).toBe("monthlyLabelCallCap");
    expect(fieldRefused({ ...valid, monthlyLabelCallCap: 1.5 })).toBe("monthlyLabelCallCap");
  });
});

describe("TS-LBL-03 FS-ACC-04 NFR-DAT-03 US3-4: a label that is not on a list is refused before any call", () => {
  const settings = loadLabelSettings(valid);

  it("accepts a mapped sensitivity label and a listed retention label", () => {
    expect(() => assertLabelChangeAllowed(settings, { sensitivityLabelId: "label-sensitive", retentionLabelName: "retention-a" })).not.toThrow();
  });

  it("refuses an unmapped sensitivity label, saying why", () => {
    expect(() => assertLabelChangeAllowed(settings, { sensitivityLabelId: "label-made-up" })).toThrow(LabelRefused);
    try {
      assertLabelChangeAllowed(settings, { sensitivityLabelId: "label-made-up" });
    } catch (error) {
      expect((error as LabelRefused).reason).toBe("unmapped_sensitivity_label");
    }
  });

  it("decision 5: refuses a retention label that is not on the list, and the message says the hub never applies a record label", () => {
    try {
      assertLabelChangeAllowed(settings, { retentionLabelName: "placeholder-retention-record" });
      throw new Error("expected a refusal");
    } catch (error) {
      expect(error).toBeInstanceOf(LabelRefused);
      expect((error as LabelRefused).reason).toBe("retention_label_not_on_list");
      expect((error as LabelRefused).message).toMatch(/never applies a retention label that declares a record/);
    }
  });

  it("refuses a change that names nothing to apply", () => {
    expect(() => assertLabelChangeAllowed(settings, {})).toThrow(LabelRefused);
  });

  it("names no label in its message, only the reason, so a label name is never logged from a refusal", () => {
    try {
      assertLabelChangeAllowed(settings, { sensitivityLabelId: "label-made-up" });
    } catch (error) {
      expect((error as LabelRefused).message).not.toContain("label-made-up");
    }
  });
});

describe("decision 4: lowering a label is the case that needs a justification", () => {
  const settings = loadLabelSettings(valid);

  it("is lowering when the new label ranks below the current one, and not when it is equal or higher", () => {
    expect(isLowering(settings, "label-restricted", "label-sensitive")).toBe(true);
    expect(isLowering(settings, "label-sensitive", "label-general")).toBe(true);
    expect(isLowering(settings, "label-general", "label-general")).toBe(false);
    expect(isLowering(settings, "label-general", "label-restricted")).toBe(false);
  });

  it("a label that is not on the list is never counted as lowering, so the mapping refusal is the one that applies", () => {
    expect(isLowering(settings, "label-unknown", "label-general")).toBe(false);
  });
});
