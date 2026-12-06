// @vitest-environment jsdom
// T037 (F-050 TS-05, TS-06, TS-22; threat model T-01, T-06, T-14, T-15 and privacy P-05): the threats that can be checked
// without the started system. Each has a pass criterion and a fail criterion from `threat-model.md`, and each check is shown to
// find a planted fault, so a pass means the check can see one. T-11 and T-12 (command bar, board moves) are F-051's. The backend's
// 429 with Retry-After is F-010's own test (`tests/unit/bff-request-pipeline.test.ts`), and the trust facts on every merged
// reply are checked on the started system in `tests/system/trust-facts.test.ts`.
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { buildTrustFacts } from "../../services/bff/src/records/trust-facts";
import { PreviewBody } from "../../apps/web/src/shared/components/PreviewCard";
import type { PreviewData } from "../../apps/web/src/shared/components/preview-context";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { DESIGN_TOKENS, isSafeTokenValue } from "../../packages/design-tokens";
import { loadContractFile, type Json } from "../helpers/openapi-refs";

const PHRASE = () => "People in the first team area can see this.";

describe("T-01 a profile override cannot carry CSS into the page", () => {
  const UNSAFE = ["#112233; background:url(https://x.example/a.png)", "url(https://x.example/a.png)", "red}body{display:none", "#12345", "calc(1px + 2px)", "#11223344"];

  /** Every property the page holds whose value is not what the package set gives: a refused override must leave none. */
  function leftOverUnsafe(element: HTMLElement): string[] {
    return [...element.style].filter((name) => /url\(|[;{}]/.test(element.style.getPropertyValue(name)));
  }

  it("t_01 an unsafe colour override is refused and the package value stays", () => {
    for (const value of UNSAFE) {
      const element = document.createElement("div");
      applyTokens("light", { light: { "color.brand.primary": value } }, element);
      expect(element.style.getPropertyValue("--color-brand-primary"), value).toBe(DESIGN_TOKENS.sets.light["color.brand.primary"].value);
      expect(leftOverUnsafe(element), value).toEqual([]);
      expect(isSafeTokenValue("color.brand.primary", value), value).toBe(false);
    }
  });

  it("t_01 a safe colour override is applied", () => {
    const element = document.createElement("div");
    applyTokens("light", { light: { "color.brand.primary": "#112233" } }, element);
    expect(element.style.getPropertyValue("--color-brand-primary")).toBe("#112233");
  });

  it("t_01 planted fault: a value set straight on the element is found by the check", () => {
    const element = document.createElement("div");
    element.style.setProperty("--color-brand-primary", "url(https://x.example/a.png)");
    expect(leftOverUnsafe(element)).toEqual(["--color-brand-primary"]);
  });
});

describe("T-14 sourceLink is null on every merged reply", () => {
  const rows = [{}, { personType: "internal" }, { sourceType: "email" }, { sourceType: "calendar" }, { migrationBatch: "b1" }, { verified: false }];
  const nonNull = (facts: { sourceLink: unknown }[]) => facts.filter((fact) => fact.sourceLink !== null);

  it("t_14 the trust facts of every kind of row have a null sourceLink", () => {
    expect(nonNull(rows.map((row) => buildTrustFacts(row, PHRASE)))).toEqual([]);
  });

  it("t_14 planted fault: a link to a record is found by the check", () => {
    expect(nonNull([{ sourceLink: { table: "person", id: "x" } }])).toHaveLength(1);
  });
});

describe("T-15 no preview shows a hidden field", () => {
  const trust = buildTrustFacts({}, PHRASE);
  const hiddenTitle = "A Hidden Title";
  const data = (maskedFields: string[]): PreviewData => ({
    kind: "person", id: "x", name: "Teodora Ash-Venn", positionTitle: hiddenTitle, organisationName: "Westmere Coordination Agency",
    sensitivity: "general", trust, maskedFields,
  });
  const shown = (previewData: PreviewData) => renderToStaticMarkup(createElement(PreviewBody, { state: { status: "ready", data: previewData } }));

  it("t_15 a masked field shows Hidden and its value is not in the card", () => {
    const html = shown(data(["positionTitle"]));
    expect(html).toContain("Hidden");
    expect(html).not.toContain(hiddenTitle);
  });

  it("t_15 planted fault: an unmasked field shows its value, which the check would find", () => {
    expect(shown(data([]))).toContain(hiddenTitle);
  });
});

describe("P-05 the trust strip names no person", () => {
  const schema = (loadContractFile("specs/050-design-system-and-modern/contracts/trust-facts.openapi.yaml").components as Json).schemas as Json;
  const properties = (document: Json) => Object.keys((document.TrustFacts as Json).properties as Json);
  const NAME_LIKE = /^(name|displayName|checkedBy|confirmedBy|enteredBy|author|owner|person|user)/i;

  it("p_05 TrustFacts refuses extra properties and has no name-like property", () => {
    expect((schema.TrustFacts as Json).additionalProperties).toBe(false);
    expect(properties(schema).filter((name) => NAME_LIKE.test(name))).toEqual([]);
  });

  it("p_05 the facts the backend builds have no name-like property", () => {
    expect(Object.keys(buildTrustFacts({}, PHRASE)).filter((name) => NAME_LIKE.test(name))).toEqual([]);
  });

  it("p_05 planted fault: a schema with a checkedBy property is found by the check", () => {
    expect(properties({ TrustFacts: { properties: { checkedBy: {}, source: {} } } }).filter((name) => NAME_LIKE.test(name))).toEqual(["checkedBy"]);
  });
});

describe("the web app never holds the profile's trustStrip block", () => {
  it("t_03 no web-app source reads trustStrip", () => {
    const source = readFileSync("apps/web/src/shared/config/web-settings.ts", "utf8");
    expect(source).not.toMatch(/whoCanSee|trustStrip/);
  });
});
