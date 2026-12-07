// The Primitives section of the style guide (F-050 FR-013, FR-014, FR-045, UI-81): each primitive, in each state it has,
// from the sample. The page shows exactly one PrimaryButton, because a view has at most one (F-013 FR-035); the title row in
// the next section therefore shows no primary action.
import { Avatar } from "../../../shared/components/Avatar";
import { Card } from "../../../shared/components/Card";
import { Chip } from "../../../shared/components/Chip";
import { ErrorState } from "../../../shared/components/ErrorState";
import { PreviewBody } from "../../../shared/components/PreviewCard";
import type { PreviewData } from "../../../shared/components/preview-context";
import { PrimaryButton } from "../../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../../shared/components/SecondaryButton";
import { Skeleton } from "../../../shared/components/Skeleton";
import { StatusPill } from "../../../shared/components/StatusPill";
import { Tabs } from "../../../shared/components/Tabs";
import { TrustStrip } from "../../../shared/components/TrustStrip";
import { PERSON_STATUS_TONES, type StatusTone } from "../../../shared/components/status-tones";
import { EmptyState } from "../../../shared/shell/EmptyState";
import { PatternFrame } from "./PatternFrame";
import { SAMPLE, organisationOf, personOf, trustFactsOf } from "../style-guide-sample";

const TONES: ReadonlyArray<{ tone: StatusTone; word: string }> = [
  { tone: "good", word: "Active" },
  { tone: "steady", word: "Steady" },
  { tone: "cooling", word: "Cooling" },
  { tone: "risk", word: "At risk" },
  { tone: "overdue", word: "Overdue" },
];

const NO_FEATURES: ReadonlySet<string> = new Set();

/** The preview card's content, shown still: the one a person sees when the pointer rests on a name. */
function previewDataOf(personId: string): PreviewData {
  const person = personOf(personId);
  return {
    kind: "person",
    id: person.id,
    name: person.name,
    positionTitle: person.positionTitle,
    organisationName: organisationOf(person.organisation).name,
    status: PERSON_STATUS_TONES[person.status],
    ownerName: personOf("SG-PER-001").name,
    sensitivity: person.trust.sensitivity,
    trust: trustFactsOf(person.trust),
    maskedFields: [],
  };
}

export function PrimitivesSection() {
  const named = SAMPLE.people.slice(0, 4);
  const sensitive = organisationOf("SG-ORG-002");
  const topicAndRoleChips = SAMPLE.chips;
  return (
    <section aria-labelledby="style-guide-primitives" data-testid="section-primitives">
      <h2 id="style-guide-primitives">Primitives</h2>

      <PatternFrame id="avatar" title="Avatar">
        <ul className="style-guide-row">
          {SAMPLE.people.map((person) => <li key={person.id}><Avatar name={person.name} besideName /> {person.name}</li>)}
        </ul>
      </PatternFrame>

      <PatternFrame id="chip" title="Chip">
        <div className="style-guide-row">
          {topicAndRoleChips.map((chip) =>
            chip.kind === "topic"
              ? <Chip key={chip.name} kind="topic" label={chip.name} />
              : <Chip key={chip.name} kind="role" roleName={chip.name} count={chip.count} lastDate={chip.lastDate} />)}
        </div>
      </PatternFrame>

      <PatternFrame id="status-pill" title="Status pill">
        <div className="style-guide-row">{TONES.map((entry) => <StatusPill key={entry.tone} tone={entry.tone} word={entry.word} />)}</div>
      </PatternFrame>

      <PatternFrame id="tabs" title="Tabs">
        <Tabs
          label="Sample record"
          registered={NO_FEATURES}
          tabs={[
            { id: "summary", label: "Summary", panel: <p>The summary tab.</p> },
            { id: "details", label: "Details", panel: <p>The details tab.</p> },
            { id: "timeline", label: "Timeline", panel: <p>The timeline tab.</p>, requires: "F-016" },
          ]}
        />
        <p className="style-guide-note">The Timeline tab is absent, not disabled, until F-016 is merged.</p>
      </PatternFrame>

      <PatternFrame id="skeleton" title="Skeleton (loading)">
        <Skeleton shape="list" rows={3} />
      </PatternFrame>

      <PatternFrame id="empty-state" title="Empty state">
        <EmptyState text="Nothing here yet." action={<SecondaryButton label="Clear filters" onClick={() => undefined} />} />
      </PatternFrame>

      <PatternFrame id="error-state" title="Error state">
        <ErrorState message="We could not load this. Try again." onTryAgain={() => undefined} />
      </PatternFrame>

      <PatternFrame id="primary-button" title="Primary button">
        <PrimaryButton label="Save changes" onClick={() => undefined} />
      </PatternFrame>

      <PatternFrame id="secondary-button" title="Secondary button">
        <SecondaryButton label="Cancel" onClick={() => undefined} />
      </PatternFrame>

      <PatternFrame id="card" title="Card">
        <Card title={sensitive.name} sentence="A synthetic organisation from the sample." metadata={[sensitive.trust.sensitivity, `${sensitive.units.length} unit`]} openPath="/design-system" />
      </PatternFrame>

      <PatternFrame id="preview-card" title="Hover preview card">
        {/* The card as it looks when open; in the app it opens on a name, after the pointer rests or on focus. */}
        <div className="preview-card preview-card-still" data-testid="preview-card" role="group" aria-label={named[1].name}>
          <PreviewBody state={{ status: "ready", data: previewDataOf(named[1].id) }} />
        </div>
      </PatternFrame>

      <PatternFrame id="trust-strip" title="Trust strip">
        <TrustStrip sensitivity={sensitive.trust.sensitivity} trust={trustFactsOf(sensitive.trust)} />
        <TrustStrip sensitivity={personOf("SG-PER-005").trust.sensitivity} trust={trustFactsOf(personOf("SG-PER-005").trust)} />
      </PatternFrame>
    </section>
  );
}
