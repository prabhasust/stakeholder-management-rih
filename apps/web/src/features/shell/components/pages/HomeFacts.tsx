// Short facts for Home's rows (owner, 15 Dec 2026): an icon and one or two words in place of a whole sentence, such as
// "At risk" for "Relationship status At risk" or "Hub" for "Entered in the hub". The full words are kept on hover (the
// title) and for a screen reader (hidden text), so the row says the same as before, only shorter on screen.
import type { IconName } from "../../../../shared/components/icon-name";
import { Icon } from "../../../../shared/components/Icon";
import { AiLabel } from "../../../../shared/components/AiLabel";
import { SensitivityBadge, type SensitivityLevel } from "../../../../shared/components/SensitivityBadge";
import { SourceLink } from "../../../../shared/components/SourceLink";
import {
  GENERAL_SENSITIVITY_WORD, TRUST_CHECKED_SHORT_WORDS, TRUST_CHECKED_WORDS, TRUST_SOURCE_SHORT_WORDS, TRUST_SOURCE_WORDS,
  TRUST_STRIP_NAME, TRUST_UNVERIFIED_WORD,
} from "../../../../shared/design-messages";
import type { TrustFacts } from "../../../../shared/records/records-client";

/** One fact: its icon and short words on screen, its full words on hover and for a screen reader. */
export function ShortFact({ icon, short, full, part }: { icon: IconName; short: string; full: string; part?: string }) {
  // Words that are already short, such as a date, are said once.
  if (short === full) {
    return <span className="home-fact" data-trust-part={part}><Icon name={icon} /><span>{short}</span></span>;
  }
  return (
    <span className="home-fact" title={full} data-trust-part={part}>
      <Icon name={icon} />
      <span aria-hidden="true">{short}</span>
      <span className="visually-hidden">{full}</span>
    </span>
  );
}

const CHECKED_ICONS: Record<TrustFacts["checked"], IconName> = {
  "ai-suggested": "ai",
  confirmed: "good",
  entered: "good",
  "not-checked": "question",
};

const LEVELS: readonly string[] = ["general", "sensitive", "restricted"];

/** A usual fact as its icon alone; its words are on hover and for a screen reader. */
function IconFact({ icon, full, part }: { icon: IconName; full: string; part?: string }) {
  return (
    <span className="home-fact home-fact-quiet" title={full} data-trust-part={part}>
      <Icon name={icon} />
      <span className="visually-hidden">{full}</span>
    </span>
  );
}

/**
 * The trust strip's facts in one compact group (F-050 FR-017 order: sensitivity, who can see, source, checked, then
 * "Unverified"). Owner, 15 Dec 2026: a usual value (general, entered in the hub, entered or confirmed by a person) is its
 * icon alone, and a word shows only where the record differs, so the odd one stands out. Every fact keeps its full words
 * on hover and for a screen reader. A level it cannot read is the most restrictive, as in the full strip (constitution P7).
 */
export function HomeTrustLine({ sensitivity, trust }: { sensitivity: string; trust: TrustFacts }) {
  const level: SensitivityLevel = LEVELS.includes(sensitivity) ? (sensitivity as SensitivityLevel) : "restricted";
  const sourceWords = TRUST_SOURCE_WORDS[trust.source];
  const checkedWords = TRUST_CHECKED_WORDS[trust.checked];
  const usualCheck = trust.checked === "entered" || trust.checked === "confirmed";
  return (
    <section className="home-trust" aria-label={TRUST_STRIP_NAME}>
      {level === "general"
        ? <IconFact icon="lock" full={GENERAL_SENSITIVITY_WORD} part="sensitivity" />
        // A sensitive record keeps its badge: it is already short, and other screens' tests find it by this id.
        : <span data-trust-part="sensitivity" data-testid="sensitivity-badge"><SensitivityBadge level={level} /></span>}
      <IconFact icon="people" full={trust.whoCanSee} part="who-can-see" />
      <span className="home-fact-group" data-trust-part="source">
        {trust.source === "hub"
          ? <IconFact icon={trust.source} full={sourceWords} />
          : <ShortFact icon={trust.source} short={TRUST_SOURCE_SHORT_WORDS[trust.source]} full={sourceWords} />}
        {trust.sourceLink !== null && <SourceLink path={`/records/${trust.sourceLink.table}/${trust.sourceLink.id}`} sourceName={sourceWords} />}
      </span>
      {trust.checked === "ai-suggested"
        ? <span className="home-fact" title={checkedWords} data-trust-part="checked"><AiLabel isConfirmed={false}>{TRUST_CHECKED_SHORT_WORDS["ai-suggested"]}</AiLabel></span>
        : usualCheck
          ? <IconFact icon={CHECKED_ICONS[trust.checked]} full={checkedWords} part="checked" />
          : <ShortFact icon={CHECKED_ICONS[trust.checked]} short={TRUST_CHECKED_SHORT_WORDS[trust.checked]} full={checkedWords} part="checked" />}
      {trust.unverified && <ShortFact icon="risk" short={TRUST_UNVERIFIED_WORD} full={TRUST_UNVERIFIED_WORD} part="unverified" />}
    </section>
  );
}
