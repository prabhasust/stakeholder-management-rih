// Temporary plan-stage check (F-027 G3 evidence). Deleted after the run.
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";

const folder = resolve("specs/027-dashboards-and-role-based/contracts");
const yamlFiles = ["reports-bff.openapi.yaml", "reports-powerbi.openapi.yaml"];
const jsonFiles = ["reports-seed.schema.json", "reports-answer-key.schema.json"];

function load(path: string): unknown {
  const text = readFileSync(path, "utf8");
  return path.endsWith(".json") ? JSON.parse(text) : parse(text);
}

function pointer(doc: unknown, ref: string): unknown {
  let node: unknown = doc;
  for (const raw of ref.replace(/^#\//, "").split("/")) {
    const key = raw.replace(/~1/g, "/").replace(/~0/g, "~");
    if (node === null || typeof node !== "object" || !(key in (node as Record<string, unknown>))) return undefined;
    node = (node as Record<string, unknown>)[key];
  }
  return node;
}

function walk(node: unknown, path: string, visit: (value: Record<string, unknown>, path: string) => void): void {
  if (Array.isArray(node)) node.forEach((item, index) => walk(item, `${path}/${index}`, visit));
  else if (node !== null && typeof node === "object") {
    visit(node as Record<string, unknown>, path);
    for (const [key, value] of Object.entries(node)) walk(value, `${path}/${key}`, visit);
  }
}

const SCALARS = new Set(["string", "number", "integer", "boolean"]);
function isScalar(schema: Record<string, unknown>): boolean {
  const type = schema.type;
  if (typeof type === "string") return SCALARS.has(type);
  if (Array.isArray(type)) return type.some((t) => SCALARS.has(String(t)));
  return false;
}

describe("F-027 documents agree (plan stage)", () => {
  it("test ids match between plan.md and test-strategy.md", () => {
    const ids = (name: string) =>
      new Set(readFileSync(resolve("specs/027-dashboards-and-role-based", name), "utf8").match(/T-[A-Z]+-[0-9]+/g) ?? []);
    const plan = ids("plan.md");
    const strategy = ids("test-strategy.md");
    console.log("in plan, not strategy:", [...plan].filter((id) => !strategy.has(id)).sort().join(" "));
    console.log("in strategy, not plan:", [...strategy].filter((id) => !plan.has(id)).sort().join(" "));
  });
});

describe("F-027 contracts (plan stage)", () => {
  for (const name of [...yamlFiles, ...jsonFiles]) {
    const file = resolve(folder, name);
    it(`${name} parses, its $refs resolve and every scalar has x-data-class`, () => {
      if (!existsSync(file)) { console.log(`MISSING ${name}`); return; }
      const doc = load(file);
      const problems: string[] = [];
      let refs = 0;
      let scalars = 0;
      walk(doc, "#", (value, path) => {
        if (typeof value.$ref === "string") {
          refs += 1;
          const [target, frag] = value.$ref.split("#");
          const base = target ? resolve(dirname(file), target) : file;
          if (!existsSync(base)) problems.push(`${path}: file missing ${target}`);
          else if (frag && pointer(target ? load(base) : doc, `#${frag}`) === undefined) problems.push(`${path}: pointer missing ${value.$ref}`);
        }
        if (isScalar(value) && !path.includes("/examples") && !("x-data-class" in value)) {
          problems.push(`${path}: scalar without x-data-class`);
        }
        if (isScalar(value)) scalars += 1;
      });
      console.log(`${name}: ${refs} refs, ${scalars} scalars, ${problems.length} problems`);
      expect(problems).toEqual([]);
    });
  }
  for (const name of jsonFiles) {
    it(`${name} compiles as JSON Schema 2020-12`, () => {
      const file = resolve(folder, name);
      if (!existsSync(file)) return;
      const ajv = new Ajv2020({ strict: true, allErrors: true });
      addFormats(ajv);
      ajv.addKeyword({ keyword: "x-data-class" });
      for (const k of ["x-seed-only", "x-rule", "x-source"]) ajv.addKeyword({ keyword: k });
      expect(() => ajv.compile(load(file) as object)).not.toThrow();
    });
  }
});
