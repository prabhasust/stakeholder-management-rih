// The profile check: reads a profile, runs the checks in the order of data model section 3, and builds the result (FR-005).
// It reads one file and the schema, writes nothing and makes no network call.
import { readFileSync, statSync } from "node:fs";
import { basename } from "node:path";
import { RULES, isRegionField } from "./rules";
import { validateAgainstSchema } from "./schema-subset";
import { CheckResult, JsonObject, JsonValue, Reason, isObject } from "./types";
import { findPlaceholders, findShapeReasons } from "./value-shapes";

/** The size limit and the nesting limit keep a hostile file from hanging the check (PF-01, T-14). */
export const MAX_PROFILE_BYTES = 256 * 1024;
const MAX_NESTING = 64;
const SCHEMA_PATH = "contracts/environment-profile/environment-profile.schema.json";
const FIELD_LIMIT = 300;

let schemaCache: object | undefined;
function profileSchema(): object {
  schemaCache ??= JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as object;
  return schemaCache;
}

function unreadable(fileName: string, message: string): CheckResult {
  return { result: "refused", profile: fileName, reasons: [{ code: "profile-unreadable", field: "", message }], placeholders: [] };
}

/** True when brackets nest deeper than the limit. Counted on the text, so a deep file is refused before it is parsed. */
function nestsTooDeeply(text: string): boolean {
  let depth = 0;
  let inString = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (inString) {
      if (char === "\\") index++;
      else if (char === '"') inString = false;
    } else if (char === '"') {
      inString = true;
    } else if (char === "{" || char === "[") {
      if (++depth > MAX_NESTING) return true;
    } else if (char === "}" || char === "]") {
      depth--;
    }
  }
  return false;
}

/** Reads and checks one profile file. A missing, unparsable, oversized or too deeply nested file is `profile-unreadable`. */
export function checkProfileFile(path: string): CheckResult {
  const fileName = basename(path);
  let text: string;
  try {
    if (statSync(path).size > MAX_PROFILE_BYTES) {
      return unreadable(fileName, "The file is larger than 256 KiB, so it was not read.");
    }
    text = readFileSync(path, "utf8");
  } catch {
    return unreadable(fileName, "The file could not be read.");
  }
  if (nestsTooDeeply(text)) {
    return unreadable(fileName, "The file nests more than 64 levels deep, so it was not read.");
  }
  try {
    return checkProfile(JSON.parse(text) as JsonValue, fileName);
  } catch {
    return unreadable(fileName, "The file is not valid JSON.");
  }
}

/** A literal where a reference belongs also fails the reference pattern; say it once, as the clearer reason. */
function dropSchemaReasonsRulesCover(schemaReasons: Reason[], ruleReasons: Reason[]): Reason[] {
  const literalFields = new Set(ruleReasons.filter((reason) => reason.code === "literal-in-reference-field").map((reason) => reason.field));
  return schemaReasons.filter((reason) => !(reason.code === "value-not-allowed" && literalFields.has(reason.field)));
}

/** Checks a parsed profile. Order: shapes first (so no message can quote a secret), then the schema, then the rules. */
export function checkProfile(profile: unknown, fileName: string): CheckResult {
  const shapeReasons = findShapeReasons(profile as JsonValue);
  const schemaReasons: Reason[] = validateAgainstSchema(profileSchema(), profile, { skipField: isRegionField });
  const ruleReasons = isObject(profile) ? RULES.flatMap((rule) => rule(profile as JsonObject)) : [];

  const reasons = [...shapeReasons, ...dropSchemaReasonsRulesCover(schemaReasons, ruleReasons), ...ruleReasons].map((reason) => ({
    ...reason,
    field: reason.field.slice(0, FIELD_LIMIT),
  }));
  const placeholders = findPlaceholders(profile as JsonValue);
  const result = reasons.length > 0 ? "refused" : placeholders.length > 0 ? "not-ready-to-deploy" : "accepted";
  return { result, profile: fileName, reasons, placeholders };
}

/** One line per reason and per placeholder, then the PROFILE CHECK line (contracts/commands.md section 1). */
export function formatText(result: CheckResult): string {
  const lines = result.reasons.map((reason) => {
    const extras = [
      reason.otherField ? `with ${reason.otherField}` : "",
      reason.value ? `value ${reason.value}` : "",
      reason.allowed ? `allowed ${reason.allowed.join(", ")}` : "",
    ].filter(Boolean);
    return `${reason.code} ${reason.field || "(file)"}: ${reason.message}${extras.length ? ` (${extras.join("; ")})` : ""}`;
  });
  lines.push(...result.placeholders.map((placeholder) => `placeholder ${placeholder.field}: ${placeholder.text}`));
  lines.push(`PROFILE CHECK: ${result.result}`);
  return lines.join("\n") + "\n";
}

export function formatJson(result: CheckResult): string {
  return JSON.stringify(result, null, 2) + "\n";
}
