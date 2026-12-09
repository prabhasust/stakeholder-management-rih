// T001 (TS-01; FR-030, FR-031, SC-010; CR-F051-01 to -04): F-051's contracts are read by a machine before any code
// is written against them. Three blocks turn green at different tasks: the two new schemas (T003), token contract
// 2.1.0 (T005) and the count door (T013).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
import { buildTokenDocument } from "../../packages/design-tokens";
import { dereference, loadContractFile, type Json } from "../helpers/openapi-refs";

const F051 = "specs/051-design-system-families-for/contracts";
// The published token contract. F-052 (CR-F052-01) changes it in F-010's folder only.
const TOKEN_SCHEMA = "specs/010-web-app-shell/contracts/design-tokens.schema.json";
const REGISTER = "specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml";
const COUNT_DOOR = "/api/v1/register/summary/by-organisation-type";

function readJson(path: string): Json {
  return JSON.parse(readFileSync(path, "utf8")) as Json;
}

/** Strict, so a mistyped keyword in a schema file is a finding. */
function compile(schema: Json) {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false, allErrors: true });
  addFormats(ajv);
  return ajv.compile(schema);
}

const entry = (kind: string, expected: Json): Json => ({ caseId: "FAM-EXAMPLE", profile: "se-lead", kind, tests: ["TS-08"], expected });
const key = (...entries: Json[]): Json => ({ packVersion: "2.10.0", simulated: true, referenceDate: "2026-12-01", entries });

const countBlock = { total: 1, groups: [{ typeName: "Agency", count: 1 }] };
const GOOD: Record<string, Json> = {
  "home-tiles": { registrations: "merged-only", shown: ["find-a-stakeholder"], absent: ["log-an-interaction"], hero: false },
  greeting: { clock: "09:00", greeting: "Good morning, Anna" },
  "header-controls": { switchState: "none-registered", shown: ["search"] },
  "org-type-counts": { stakeholders: countBlock, organisations: countBlock },
  "home-rows": {
    registrations: "none",
    rows: ["due-soon", "recent-changes", "to-confirm", "needs-attention", "open-risks"].map((row) => ({ row, state: "empty-state", itemCount: 0 })),
  },
};

describe("the two F-051 schemas (turns green at T003)", () => {
  it("compiles the answer-key schema and accepts one good entry of every kind", () => {
    const validate = compile(readJson(`${F051}/families-answer-key.schema.json`));
    for (const [kind, expected] of Object.entries(GOOD)) {
      expect(validate(key(entry(kind, expected))), `${kind}: ${JSON.stringify(validate.errors)}`).toBe(true);
    }
  });

  it.each(Object.keys(GOOD))("refuses a %s entry holding another kind's expected shape", (kind) => {
    const validate = compile(readJson(`${F051}/families-answer-key.schema.json`));
    const otherShape = kind === "home-tiles" ? GOOD.greeting : GOOD["home-tiles"];
    expect(validate(key(entry(kind, otherShape)))).toBe(false);
  });

  it("compiles the sample schema, accepts a good theme block and refuses an undeclared property", () => {
    const validate = compile(readJson(`${F051}/families-sample.schema.json`));
    const good = {
      simulated: true,
      theme: {
        userDisplayName: "Test Person",
        cards: Array.from({ length: 5 }, (_, index) => ({ title: `Card ${index + 1}`, icon: "home", body: "Body" })),
        chips: ["good", "steady", "risk"].map((tone) => ({ word: tone, tone })),
        donut: { title: "By type", total: 1, groups: [{ name: "Agency", count: 1 }] },
      },
    };
    expect(validate(good), JSON.stringify(validate.errors)).toBe(true);
    expect(validate({ ...good, extra: true })).toBe(false);
  });

  it("validates the answer key and the theme sample the generator wrote", () => {
    const answerKey = compile(readJson(`${F051}/families-answer-key.schema.json`));
    expect(answerKey(readJson("data/synthetic/generated/families-answer-key.json")), JSON.stringify(answerKey.errors?.slice(0, 3))).toBe(true);
    const theme = compile(readJson(`${F051}/families-sample.schema.json`));
    expect(theme(readJson("data/synthetic/generated/theme-sample.json")), JSON.stringify(theme.errors?.slice(0, 3))).toBe(true);
  });
});

/** Every token name data-model.md section 1 adds or keeps. */
const SEMANTIC = [
  "button.primary.case", "button.secondary.case", "tab.label.case", "menu.item.case", "font.family", "font.weight.medium",
  "radius.card", "color.brand.primary", "color.brand.dark", "color.brand.light", "color.brand.line", "color.brand.accent",
  "color.canvas", "color.border.hairline", "color.kind.interaction", "color.kind.commitment", "color.kind.issue", "color.kind.risk",
];
const COMPONENTS = [
  "sidebar.background", "sidebar.text", "sidebar.group.text", "sidebar.current.background", "sidebar.current.bar",
  "header.background", "header.accent", "canvas.background", "card.background", "title.text", "badge.background", "badge.icon",
  "strip.interaction", "strip.commitment", "strip.issue", "strip.risk", "input.border", "toggle.selected.background",
  "toggle.selected.text", "button.secondary.case", "tab.label.case", "menu.item.case", "type.page-title.size", "type.page-title.weight",
  "type.heading.size", "type.heading.weight", "type.heading.line", "type.body.size", "type.body.weight", "type.body.line",
  "type.label.size", "type.label.weight", "type.number.size", "type.number.variant", "mark.background", "mark.text",
  "home.tile.background", "home.tile.border",
].map((name) => `component.${name}`);

describe("token contract 2.2.0 (F-051 added the theme at 2.1.0; F-052 CR-F052-01 is 2.2.0)", () => {
  it("is version 2.2.0 and accepts the token document the package writes", () => {
    const schema = readJson(TOKEN_SCHEMA);
    expect(schema.title).toMatch(/2\.2\.0/);
    const validate = compile(schema);
    const document = buildTokenDocument();
    expect(validate(document), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    expect(document.tokenSetVersion).toBe("2.2.0");
  });

  it("holds every name of data-model.md section 1", () => {
    const document = buildTokenDocument();
    expect(SEMANTIC.filter((name) => !(name in document.sets.light))).toEqual([]);
    expect(COMPONENTS.filter((name) => !(name in document.components))).toEqual([]);
  });
});

/** The count door's reply schema, read from the register contract with every `$ref` followed. */
function countReplySchema(): Json {
  const door = (loadContractFile(REGISTER).paths as Record<string, Json>)[COUNT_DOOR];
  expect(door, `${COUNT_DOOR} is in the register contract`).toBeDefined();
  const reply = ((door.get as Json).responses as Record<string, Json>)["200"];
  const schema = ((reply.content as Json)["application/json"] as Json).schema as Json;
  return dereference(REGISTER, schema) as Json;
}

/** JSON Schema cannot add up a list, so the "groups add up to total" rule of data-model.md section 3 is checked here. */
const addsUp = (block: { total: number; groups: Array<{ count: number }> }): boolean =>
  block.groups.reduce((sum, group) => sum + group.count, 0) === block.total;

describe("the count door in the register contract (turns green at T013)", () => {
  const block = { total: 2, groups: [{ organisationType: { id: "7b0b6f2e-1c1a-4f55-9a51-2f8b1f0d9c01", name: "Agency" }, count: 1 }, { organisationType: null, count: 1 }] };
  const reply = { stakeholders: block, organisations: block };

  it("accepts a good reply and refuses an undeclared property or more than 50 groups", () => {
    const ajv = new Ajv2020({ strict: false });
    addFormats(ajv);
    const validate = ajv.compile(countReplySchema());
    expect(validate(reply), JSON.stringify(validate.errors)).toBe(true);
    expect(validate({ ...reply, names: [] })).toBe(false);
    const tooMany = { total: 51, groups: Array.from({ length: 51 }, () => ({ organisationType: null, count: 1 })) };
    expect(validate({ stakeholders: tooMany, organisations: block })).toBe(false);
  });

  it("refuses a group count that does not add up to total", () => {
    countReplySchema();
    expect(addsUp(block)).toBe(true);
    expect(addsUp({ ...block, total: 3 })).toBe(false);
  });
});
