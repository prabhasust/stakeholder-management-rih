// The folder layout setting and the label mapping version (FR-008, FR-037, P16; data-model §3).
// Scopes, libraries, folders and groups are a setting, not code: a scope added to the setting is used with no code change.
// The setting is checked against contracts/document-folder-layout.schema.json, and then for what a schema cannot say:
// every scope has exactly one folder for each level, and no scope is named twice.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";

export const DEFAULT_LAYOUT_PATH = "services/bff/src/config/document-folder-layout.json";
export const LAYOUT_SCHEMA_PATH = "specs/007-document-store-connector/contracts/document-folder-layout.schema.json";
/** F-008's label settings file (simulated values). The connector reads it and keeps no copy (DEC-F007-10). */
export const LABEL_SETTINGS_PATH = "infra/profiles/proposed/label-settings.simulation.json";

export interface LayoutFolder {
  level: string;
  folderName: string;
  groupId: string;
}

export interface LayoutScope {
  scope: string;
  libraryName: string;
  folders: LayoutFolder[];
}

export interface FolderLayout {
  version: string;
  siteId: string;
  /** Ordered lowest to highest. */
  levels: string[];
  stagingFolderName: "_srih-move";
  scopes: LayoutScope[];
  /** The folder of one scope and level, or undefined when the setting has none. */
  folderFor(scope: string, level: string): LayoutFolder | undefined;
  libraryFor(scope: string): LayoutScope | undefined;
}

/** Names what is wrong with the setting, so the person editing it knows where to look. */
export class FolderLayoutError extends Error {
  public constructor(reason: string) {
    super(`Folder layout setting: ${reason}`);
    this.name = "FolderLayoutError";
  }
}

let schemaCheck: ((value: unknown) => string[]) | undefined;

function checkAgainstSchema(value: unknown): string[] {
  if (!schemaCheck) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(LAYOUT_SCHEMA_PATH, "utf8")));
    schemaCheck = (candidate) => (validate(candidate) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath || "the setting"} ${error.message ?? ""}`));
  }
  return schemaCheck(value);
}

/** Checks a parsed setting and returns it with its two look-ups. Throws `FolderLayoutError` on the first problem. */
export function readFolderLayout(raw: unknown): FolderLayout {
  const problems = checkAgainstSchema(raw);
  if (problems.length > 0) throw new FolderLayoutError(problems.join("; "));
  const setting = raw as Omit<FolderLayout, "folderFor" | "libraryFor">;

  const seenScopes = new Set<string>();
  for (const scope of setting.scopes) {
    if (seenScopes.has(scope.scope)) throw new FolderLayoutError(`the scope ${scope.scope} is named twice`);
    seenScopes.add(scope.scope);
    const levels = scope.folders.map((folder) => folder.level);
    for (const level of setting.levels) {
      if (levels.filter((found) => found === level).length !== 1) {
        throw new FolderLayoutError(`the scope ${scope.scope} needs exactly one folder for the level ${level}`);
      }
    }
    for (const level of levels) {
      if (!setting.levels.includes(level)) throw new FolderLayoutError(`the scope ${scope.scope} names the level ${level}, which is not in levels`);
    }
  }

  const copy = structuredClone(setting);
  return {
    ...copy,
    folderFor: (scope, level) => copy.scopes.find((entry) => entry.scope === scope)?.folders.find((folder) => folder.level === level),
    libraryFor: (scope) => copy.scopes.find((entry) => entry.scope === scope),
  };
}

/** Reads the setting file; the default is the hub's committed setting. */
export function loadFolderLayout(path: string = DEFAULT_LAYOUT_PATH): FolderLayout {
  return readFolderLayout(JSON.parse(readFileSync(path, "utf8")) as unknown);
}

/**
 * The version of F-008's label mapping. F-008's setting has no `version` field yet, so the version is the SHA-256 of
 * the settings file's text (data-model §3, research R-06): any change to the file gives a new version.
 */
export function readLabelMappingVersion(settingsText: string = readFileSync(LABEL_SETTINGS_PATH, "utf8")): string {
  return `sha256:${createHash("sha256").update(settingsText, "utf8").digest("hex")}`;
}
