// The style guide (F-050 FR-045, UI-80 to UI-83): one page that shows the tokens, the primitives and the patterns F-050 builds,
// from synthetic sample content only. It is loaded as its own chunk and only when the mode is simulated or sandbox (see
// style-guide-route.ts). Three controls change only this page: the value set, the density and, for F-021, F-024, F-030 and
// F-035, whether that feature is "merged". They live in this page's memory and are gone when the page is left.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PreviewLoaderProvider, type PreviewData, type PreviewLoader } from "../../shared/components/preview-context";
import { PERSON_STATUS_TONES } from "../../shared/components/status-tones";
import { applyTokens } from "../../shared/theme/apply-tokens";
import { Card } from "../../shared/theme-components/Card";
import { Page } from "../../shared/theme-components/Page";
import type { TokenSetName } from "../../../../../packages/design-tokens";
import { CommonPatternsSection, type BuildState } from "./sections/CommonPatternsSection";
import { PeopleDirectorySection } from "./sections/PeopleDirectorySection";
import { PrimitivesSection } from "./sections/PrimitivesSection";
import { TokensSection } from "./sections/TokensSection";
import { UseTheTheme } from "./sections/UseTheTheme";
import { organisationOf, personOf, trustFactsOf, type BuildStateValue, type Feature } from "./style-guide-sample";
import "./style-guide.css";

const SET_LABELS: Record<TokenSetName, string> = { light: "Light", dark: "Dark", contrast: "Contrast" };
type Density = "comfortable" | "compact";
const DENSITY_LABELS: Record<Density, string> = { comfortable: "Comfortable", compact: "Compact" };
const FEATURES: readonly Feature[] = ["F-021", "F-024", "F-030", "F-035"];
const BUILD_STATE_LABELS: Record<BuildStateValue, string> = { merged: "Merged", "not-merged": "Not merged" };
const NOT_MERGED: BuildState = { "F-021": "not-merged", "F-024": "not-merged", "F-030": "not-merged", "F-035": "not-merged" };

/** The preview card's data from the sample, so a name's hover card works with no request to the hub. */
const sampleLoader: PreviewLoader = async (kind, id) => {
  if (kind === "organisation") {
    const organisation = organisationOf(id);
    return { kind, id, name: organisation.name, organisationType: "Agency", parentName: null, status: PERSON_STATUS_TONES.active, sensitivity: organisation.trust.sensitivity, trust: trustFactsOf(organisation.trust), maskedFields: [] } satisfies PreviewData;
  }
  const person = personOf(id);
  return {
    kind,
    id,
    name: person.name,
    positionTitle: person.positionTitle,
    organisationName: organisationOf(person.organisation).name,
    status: PERSON_STATUS_TONES[person.status],
    ownerName: personOf("SG-PER-001").name,
    sensitivity: person.trust.sensitivity,
    trust: trustFactsOf(person.trust),
    maskedFields: [],
  } satisfies PreviewData;
};

/** A group of radio buttons that picks one option; a native radio group, so arrow keys and a screen reader work as expected. */
function Choice<T extends string>({ name, options, value, onChange }: { name: string; options: Record<T, string>; value: T; onChange: (next: T) => void }): ReactNode {
  return (
    <div role="radiogroup" aria-label={name} className="style-guide-choice">
      <span className="style-guide-choice-name" aria-hidden="true">{name}</span>
      {(Object.keys(options) as T[]).map((option) => (
        <label key={option}>
          <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} />
          {options[option]}
        </label>
      ))}
    </div>
  );
}

export default function StyleGuidePage() {
  const [set, setSet] = useState<TokenSetName>("light");
  const [density, setDensity] = useState<Density>("comfortable");
  const [buildState, setBuildState] = useState<BuildState>(NOT_MERGED);
  const preview = useRef<HTMLDivElement>(null);

  // The chosen set goes on this page's wrapper only, so the shell around it keeps the person's own set.
  useEffect(() => {
    if (preview.current !== null) applyTokens(set, {}, preview.current);
  }, [set]);

  return (
    <PreviewLoaderProvider value={sampleLoader}>
      <Page description="Synthetic sample content only. The controls change this page and nothing else.">
        <Card>
          <form className="style-guide-controls" aria-label="Style guide controls" onSubmit={(event) => event.preventDefault()}>
            <Choice name="Value set" options={SET_LABELS} value={set} onChange={setSet} />
            <Choice name="Density" options={DENSITY_LABELS} value={density} onChange={setDensity} />
            {FEATURES.map((feature) => (
              <Choice
                key={feature}
                name={`${feature} build state`}
                options={BUILD_STATE_LABELS}
                value={buildState[feature]}
                onChange={(next) => setBuildState({ ...buildState, [feature]: next })}
              />
            ))}
          </form>
        </Card>
        <div ref={preview} className="style-guide-preview" data-testid="style-guide-preview" data-set={set} data-density={density}>
          <UseTheTheme />
          <TokensSection set={set} />
          <PrimitivesSection />
          <CommonPatternsSection buildState={buildState} />
          <PeopleDirectorySection />
        </div>
      </Page>
    </PreviewLoaderProvider>
  );
}
