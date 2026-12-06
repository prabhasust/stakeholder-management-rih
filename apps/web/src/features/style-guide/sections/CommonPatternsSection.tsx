// The Common patterns section of the style guide (F-050 FR-053 to FR-060, FR-062, FR-045, UI-81): the title row, header band,
// chips row, quick-link row, profile card, count tiles, grouped section, record tabs, assistant panel and dashboard look, each
// from the sample with its empty state. The quick-link row, the profile card and the tabs follow the build-state controls;
// the controls are this page's own and nothing outside the page reads them.
import { AssistantPanel } from "../../../shared/components/AssistantPanel";
import { DashboardLook } from "../../../shared/components/DashboardLook";
import { ProfileCard } from "../../../shared/components/ProfileCard";
import { Tabs } from "../../../shared/components/Tabs";
import type { QuickAction } from "../../../shared/components/quick-actions";
import { PERSON_STATUS_TONES } from "../../../shared/components/status-tones";
import { ProfileBand } from "../../../shared/families/people-directory/ProfileBand";
import { ChipsRow } from "../../../shared/records/ChipsRow";
import { CountTiles } from "../../../shared/records/CountTiles";
import { DetailSections } from "../../../shared/records/DetailSections";
import { QUICK_LINKS, QuickLinkRow } from "../../../shared/records/QuickLinkRow";
import { TitleRow, statusWord } from "../../../shared/records/RecordHeader";
import type { RecordView } from "../../../shared/records/records-client";
import { formatDate } from "../../../shared/format/date-time";
import { PatternFrame } from "./PatternFrame";
import { SAMPLE, organisationOf, personOf, trustFactsOf, type BuildStateValue, type Feature } from "../style-guide-sample";

export type BuildState = Record<Feature, BuildStateValue>;

/** The round actions each feature brings to the profile card. ASSUMPTION: the sample does not say which feature carries which. */
const ACTION_BY_FEATURE: Partial<Record<Feature, Omit<QuickAction, "run">>> = {
  "F-021": { id: "log-interaction", label: "Log an interaction", icon: "calendar" },
  "F-024": { id: "email", label: "Email", icon: "email" },
  "F-035": { id: "follow", label: "Follow", icon: "follow" },
};

/** The sample person as a record view, for the grouped section. */
function recordViewOf(personId: string): RecordView {
  const person = personOf(personId);
  return {
    id: person.id,
    table: "person",
    version: "1",
    displayName: person.name,
    state: "active",
    sensitivity: person.trust.sensitivity as RecordView["sensitivity"],
    fields: { positionTitle: person.positionTitle, organisation: organisationOf(person.organisation).name, status: statusWord(person.status), lastContact: SAMPLE.referenceDate, email: null },
    maskedFields: ["email"],
    allowedActions: [],
    trust: trustFactsOf(person.trust),
  };
}

const nothing = () => undefined;

export function CommonPatternsSection({ buildState }: { buildState: BuildState }) {
  const person = personOf("SG-PER-002");
  const owner = personOf("SG-PER-001");
  const organisation = organisationOf(person.organisation);
  const mergedFeatures = (Object.keys(buildState) as Feature[]).filter((feature) => buildState[feature] === "merged");
  const featureOfItem = new Map<string, Feature>(QUICK_LINKS.map((link) => [link.itemKey, link.feature]));
  const actions: QuickAction[] = mergedFeatures.flatMap((feature) => {
    const action = ACTION_BY_FEATURE[feature];
    return action === undefined ? [] : [{ ...action, run: nothing }];
  });
  const registered = new Set(mergedFeatures);
  const status = PERSON_STATUS_TONES[person.status];
  const tiles = SAMPLE.tiles.map((tile) => ({ label: tile.label, number: tile.number, status: tile.status === "overdue" ? ("overdue" as const) : undefined }));
  const series = SAMPLE.series[0];

  return (
    <section aria-labelledby="style-guide-common" data-testid="section-common">
      <h2 id="style-guide-common">Common patterns</h2>

      <PatternFrame id="title-row" title="Title row" emptyState={<p>With no action allowed, no primary button and no menu is drawn. The primary button is shown once, under Primitives.</p>}>
        <TitleRow listName="Stakeholders" listPath="/stakeholders" name={person.name} typeLabel="Person" moreActions={[{ label: "Archive", run: nothing }]} />
      </PatternFrame>

      <PatternFrame id="header-band" title="Header band" emptyState={<p>A fact you may not see shows as Hidden with a lock, never as a blank.</p>}>
        <ProfileBand
          kind="person"
          name={person.name}
          positionTitle={person.positionTitle}
          organisation={{ name: organisation.name, path: "/design-system" }}
          status={status}
          owners={[owner.name]}
          sensitivity={person.trust.sensitivity}
          trust={trustFactsOf(person.trust)}
          facts={[{ label: "Last contact", content: formatDate(SAMPLE.referenceDate) }, { label: "Email", masked: true }]}
        />
      </PatternFrame>

      <PatternFrame id="chips-row" title="Chips row" emptyState={<p>With no topics or roles seen, the row is empty, and no Add chip shows unless a merged feature gives a way to add one.</p>}>
        <ChipsRow
          topics={SAMPLE.chips.flatMap((chip) => (chip.kind === "topic" ? [chip.name] : []))}
          roles={SAMPLE.chips.flatMap((chip) => (chip.kind === "role" ? [{ name: chip.name, count: chip.count, lastDate: chip.lastDate }] : []))}
          allowedActions={[]}
        />
      </PatternFrame>

      <PatternFrame
        id="quick-link-row"
        title="Quick-link row"
        filledBy={["F-021", "F-024", "F-030", "F-035"]}
        emptyState={<p>With none of the four merged, the row shows no link, and no disabled link.</p>}
      >
        <QuickLinkRow recordId={person.id} isRegistered={(itemKey) => registered.has(featureOfItem.get(itemKey) as Feature)} />
      </PatternFrame>

      <PatternFrame id="profile-card" title="Profile card" emptyState={<p>With none of the actions merged, the card shows no round button, and none shown disabled.</p>}>
        <ProfileCard
          name={person.name}
          positionTitle={person.positionTitle}
          organisationName={organisation.name}
          actions={actions}
          facts={[{ label: "Last contact", value: formatDate(SAMPLE.referenceDate) }]}
        />
      </PatternFrame>

      <PatternFrame id="count-tiles" title="Count tiles" emptyState={<CountTiles tiles={[{ label: "Issues", number: 0 }]} />}>
        <CountTiles tiles={tiles} />
      </PatternFrame>

      <PatternFrame id="grouped-section" title="Grouped section" emptyState={<p>With no series over time, no chart is drawn.</p>}>
        <DetailSections
          record={recordViewOf(person.id)}
          narrow={false}
          sections={[
            {
              title: "About",
              fields: [
                { field: "positionTitle", label: "Position title" },
                { field: "organisation", label: "Organisation" },
                { field: "lastContact", label: "Last contact", kind: "date" },
                { field: "email", label: "Email" },
              ],
              series: { label: series.label, points: series.points },
            },
          ]}
        />
      </PatternFrame>

      <PatternFrame
        id="record-tabs"
        title="Record tabs"
        filledBy={["F-016", "F-021", "F-024"]}
        emptyState={<p>A tab whose feature is not merged is absent, not disabled.</p>}
      >
        <Tabs
          label="Sample record"
          registered={registered}
          tabs={[
            { id: "summary", label: "Summary", panel: <p>The summary tab.</p> },
            { id: "details", label: "Details", panel: <p>The details tab.</p> },
            { id: "roles", label: "Roles seen", panel: <p>The roles seen tab.</p> },
            { id: "timeline", label: "Timeline", panel: <p>The timeline tab.</p>, requires: "F-016" },
            { id: "commitments", label: "Commitments", panel: <p>The commitments tab.</p>, requires: "F-021" },
            { id: "documents", label: "Documents", panel: <p>The documents tab.</p>, requires: "F-024" },
          ]}
        />
      </PatternFrame>

      <PatternFrame
        id="assistant-panel"
        title="Assistant panel"
        filledBy={["F-028"]}
        emptyState={
          <>
            <AssistantPanel state="empty" />
            <AssistantPanel state="unavailable" />
          </>
        }
      >
        <AssistantPanel
          state="ready"
          questions={["Who owns this relationship?", "What changed this month?"]}
          answers={[{ question: "Who owns this relationship?", text: `${owner.name} is the primary owner.`, sources: [{ path: "/design-system", name: "Sample record" }] }]}
          nextActions={[{ label: "Draft a note", openDraft: nothing }]}
        />
      </PatternFrame>

      <PatternFrame id="dashboard-look" title="Dashboard look" emptyState={<p>With no records, the table shows no rows and the tiles show 0.</p>}>
        <DashboardLook
          tiles={tiles}
          series={{ label: series.label, points: series.points }}
          rows={SAMPLE.workRecords.slice(0, 4).map((record) => ({ name: record.title, status: record.status, word: statusWord(record.status) }))}
        />
      </PatternFrame>
    </section>
  );
}
