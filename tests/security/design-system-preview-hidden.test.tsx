// @vitest-environment jsdom
// T037 (F-050 TS-05, threat model T-15): no preview shows a hidden field. Its own file because it renders a React component:
// the root type check reads `.ts` files only, and the web app's reads `.tsx`. The other threat checks are in
// `design-system-threats.test.ts`. The check is shown to find a planted fault, so a pass means it can see one.
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { buildTrustFacts } from "../../services/bff/src/records/trust-facts";
import { PreviewBody } from "../../apps/web/src/shared/components/PreviewCard";
import type { PreviewData } from "../../apps/web/src/shared/components/preview-context";

describe("T-15 no preview shows a hidden field", () => {
  const trust = buildTrustFacts({}, () => "People in the first team area can see this.");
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
