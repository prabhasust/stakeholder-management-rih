// The trust strip of FS §9.3 (F-050 FR-017, FR-018): one line that tells a person how far to trust a record. In this order:
// how sensitive it is, who can see it, where it came from and whether a person has checked it, with "Unverified" after
// those while it is. The facts come from the backend (`trust` on every record view); this component only shows them.
//
// It never shows a ring-fence code or a person's name: the backend sends the words for "who can see it" and never names
// who checked the record. Every value is rendered as text, never as markup. A level it cannot read is shown as the most
// restrictive one (constitution P7).
import type { TrustFacts } from "../records/records-client";
import { AiLabel } from "./AiLabel";
import { Icon } from "./Icon";
import { SensitivityBadge, type SensitivityLevel } from "./SensitivityBadge";
import { SourceLink } from "./SourceLink";
import {
  GENERAL_SENSITIVITY_WORD, TRUST_CHECKED_WORDS, TRUST_SOURCE_WORDS, TRUST_STRIP_NAME, TRUST_UNVERIFIED_WORD,
} from "../design-messages";
import "./TrustStrip.css";

const LEVELS: readonly string[] = ["general", "sensitive", "restricted"];

/** The level to show: the record's own when it is one of the three, else the most restrictive. */
function levelToShow(sensitivity: string | undefined): SensitivityLevel {
  return LEVELS.includes(sensitivity ?? "") ? (sensitivity as SensitivityLevel) : "restricted";
}

interface TrustStripProps {
  /** The record's sensitivity from its view (part a). */
  sensitivity: string;
  /** The facts the backend worked out (parts b to d). */
  trust: TrustFacts;
  /** False inside the hover preview card, which has no tab stops: the source is named but not linked there. */
  linkSource?: boolean;
}

/** The strip: a region named "About this record" with its four parts, in order. */
export function TrustStrip({ sensitivity, trust, linkSource = true }: TrustStripProps) {
  const level = levelToShow(sensitivity);
  const sourceWords = TRUST_SOURCE_WORDS[trust.source];
  const checkedWords = TRUST_CHECKED_WORDS[trust.checked];
  return (
    <section className="trust-strip" aria-label={TRUST_STRIP_NAME}>
      <span className="trust-strip-part" data-trust-part="sensitivity">
        {/* The test id keeps F-013's locator for a sensitive record's badge; a general record has none. */}
        {level === "general" ? <span>{GENERAL_SENSITIVITY_WORD}</span> : <span data-testid="sensitivity-badge"><SensitivityBadge level={level} /></span>}
      </span>
      <span className="trust-strip-part" data-trust-part="who-can-see">{trust.whoCanSee}</span>
      <span className="trust-strip-part" data-trust-part="source">
        <Icon name={trust.source} />
        <span>{sourceWords}</span>
        {linkSource && trust.sourceLink !== null && <SourceLink path={`/records/${trust.sourceLink.table}/${trust.sourceLink.id}`} sourceName={sourceWords} />}
      </span>
      <span className="trust-strip-part" data-trust-part="checked">
        {trust.checked === "ai-suggested" ? <AiLabel isConfirmed={false}>{checkedWords}</AiLabel> : <span>{checkedWords}</span>}
      </span>
      {trust.unverified && <span className="trust-strip-part" data-trust-part="unverified"><Icon name="risk" />{TRUST_UNVERIFIED_WORD}</span>}
    </section>
  );
}
