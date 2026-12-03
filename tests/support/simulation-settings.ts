// Test helpers for the security settings (convergence feedback 2, decision 4).
// `packages/security-domain/src/settings.ts` is the only reader of the labels. These helpers only build the raw
// object it reads, so no test parses a label file by itself.
import { readFileSync } from "node:fs";
import { loadSecuritySettings, type SecuritySettings } from "../../packages/security-domain/src/settings";

const SECURITY_PROFILE = "infra/profiles/proposed/security-settings.simulation.json";
const LABEL_PROFILE = "infra/profiles/proposed/label-settings.simulation.json";

/** Three sensitivity labels, one for each level: the smallest label list the reader accepts. */
export const exampleSensitivityLabels = [
  { id: "label-general", name: "General", level: "general" },
  { id: "label-sensitive", name: "Sensitive", level: "sensitive" },
  { id: "label-restricted", name: "Restricted", level: "restricted" },
];

/** The settings that are not about labels and have no default: the three addresses. */
export const addressSettings = {
  securityMonitorAddress: "http://127.0.0.1:3000/v1/mock-runs/run-1/siem",
  privilegedAccessAddress: "http://127.0.0.1:3000/v1/mock-runs/run-2/pam",
  auditLabelsAddress: "http://127.0.0.1:3000/v1/mock-runs/run-3/m365",
};

/** The smallest raw settings the reader accepts. */
export const smallestRawSettings = { sensitivityLabels: exampleSensitivityLabels, ...addressSettings };

/** Loads the given raw label keys on top of the smallest raw settings, through the one reader. */
export function loadWithLabels(labelKeys: unknown): SecuritySettings {
  return loadSecuritySettings({ ...smallestRawSettings, ...(labelKeys as object) });
}

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
}

/** The simulation profile: the security settings file, with the label values of the label profile on top. */
export function rawSimulationSettings(): Record<string, unknown> {
  return { ...readJson(SECURITY_PROFILE), ...readJson(LABEL_PROFILE) };
}

export function loadSimulationSettings(): SecuritySettings {
  return loadSecuritySettings(rawSimulationSettings());
}
