// T031 (F-050 FR-045, FR-055, G3 condition 6b): no module outside apps/web/src/features/style-guide/ imports or reads the
// style guide's build-state value. The scan is proved with one planted violation, so a pass means the scan can see one.
import { describe, expect, it } from "vitest";
import { buildStateReads, sourceFilesUnder, STYLE_GUIDE_FOLDER } from "../support/build-state-scan";

describe("style-guide build state stays in the style guide", () => {
  it("fr_045 the scan finds a planted read of the build state outside the folder", () => {
    const planted = [{ path: "apps/web/src/features/register/Planted.tsx", text: "const merged = useBuildState()[\"F-021\"];\n" }];
    expect(buildStateReads(planted)).toHaveLength(1);
  });

  it("fr_045 the scan finds a planted import of a style-guide module other than the route file", () => {
    const planted = [{ path: "apps/web/src/shared/Planted.tsx", text: "import { x } from \"../features/style-guide/build-state\";\n" }];
    expect(buildStateReads(planted)).toHaveLength(1);
  });

  it("fr_045 the scan lets the route file's import and the style-guide folder's own use through", () => {
    const allowed = [
      { path: "apps/web/src/features/shell/components/Shell.tsx", text: "import { styleGuideRouteOf } from \"../../style-guide/style-guide-route\";\n" },
      { path: `${STYLE_GUIDE_FOLDER}/StyleGuidePage.tsx`, text: "const [buildState, setBuildState] = useState(\"not-merged\");\n" },
    ];
    expect(buildStateReads(allowed)).toEqual([]);
  });

  it("fr_045 no module of the web app outside the style-guide folder reads the build state", () => {
    expect(buildStateReads(sourceFilesUnder("apps/web/src"))).toEqual([]);
  });
});
