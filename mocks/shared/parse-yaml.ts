// One place that reads YAML text for the mocks, using the declared `yaml` package (ADR-001, amended).
import { parseDocument } from "yaml";

/**
 * Parses one YAML document with the core schema. Aliases are refused outright (maxAliasCount 0 when it is turned into
 * values) and any warning, such as an unknown tag, is treated as an error, so a file cannot build anything beyond
 * plain data.
 */
export function parseYaml(text: string): unknown {
  const document = parseDocument(text, { schema: "core" });
  const problem = document.errors[0] ?? document.warnings[0];
  if (problem) throw problem;
  return document.toJS({ maxAliasCount: 0 });
}
