// T-SET-04: the folder layout and the label mapping are settings with versions (FR-037, Story 3 scenario 5, P16).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readFolderLayout, readLabelMappingVersion } from "../../connectors/document-store/folder-layout";

const DEFAULT_LAYOUT_PATH = "services/bff/src/config/document-folder-layout.json";
const LABEL_SETTINGS_PATH = "infra/profiles/proposed/label-settings.simulation.json";

function defaultLayout(): { version: string; scopes: Array<{ scope: string; libraryName: string; folders: Array<{ level: string; folderName: string; groupId: string }> }> } {
  return JSON.parse(readFileSync(DEFAULT_LAYOUT_PATH, "utf8"));
}

describe("T-SET-04 a scope is a setting, not code", () => {
  it("returns a scope that only the layout setting adds", () => {
    const layout = defaultLayout();
    layout.version = "1.1.0";
    layout.scopes.push({
      scope: "placeholder-scope-c",
      libraryName: "Placeholder scope C",
      folders: ["general", "sensitive", "restricted"].map((level) => ({ level, folderName: level, groupId: `group-placeholder-scope-c-${level}` })),
    });
    const read = readFolderLayout(layout);
    expect(read.scopes.map((scope) => scope.scope)).toContain("placeholder-scope-c");
    expect(read.folderFor("placeholder-scope-c", "restricted")?.groupId).toBe("group-placeholder-scope-c-restricted");
  });

  it("reports the layout's version, and a changed layout reports its new version", () => {
    expect(readFolderLayout(defaultLayout()).version).toBe("1.0.0");
    expect(readFolderLayout({ ...defaultLayout(), version: "1.0.1" }).version).toBe("1.0.1");
  });

  it("reports a version for the label mapping, and a changed mapping reports a new one", () => {
    const text = readFileSync(LABEL_SETTINGS_PATH, "utf8");
    const version = readLabelMappingVersion(text);
    expect(version).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(readLabelMappingVersion(text)).toBe(version);
    expect(readLabelMappingVersion(text.replace("placeholder-label-restricted", "placeholder-label-restricted-2"))).not.toBe(version);
  });
});
