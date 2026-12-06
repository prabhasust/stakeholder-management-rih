// The People directory section of the style guide (F-050 FR-022 to FR-028, FR-061, FR-045, UI-81): the people grid, the
// organisation chart and the conversation list, from the sample, each with its empty state. The names are links with the hover
// preview card; the page's loader answers from the sample, so nothing is asked of the hub.
import { ConversationList } from "../../../shared/components/ConversationList";
import { PERSON_STATUS_TONES } from "../../../shared/components/status-tones";
import { OrganisationChart, type ChartNode } from "../../../shared/families/people-directory/OrganisationChart";
import { PeopleGrid, type GridPerson } from "../../../shared/families/people-directory/PeopleGrid";
import { PatternFrame } from "./PatternFrame";
import { SAMPLE, organisationOf, personOf } from "../style-guide-sample";

/** The sample's two organisations as one tree: the office with the hidden level above it left out, and its unit below. */
function sampleTree(): ChartNode {
  const office = organisationOf("SG-ORG-002");
  return { id: office.id, name: office.name, children: office.units.map((unit) => ({ id: unit.id, name: unit.name, children: [] })) };
}

export function PeopleDirectorySection() {
  const people: GridPerson[] = SAMPLE.people.map((person) => ({
    id: person.id,
    name: person.name,
    positionTitle: person.positionTitle,
    organisationName: organisationOf(person.organisation).name,
    status: PERSON_STATUS_TONES[person.status],
    lastContact: "None yet",
    ownerName: "No primary owner",
    path: "/design-system",
  }));
  const tree = sampleTree();
  const rows = SAMPLE.conversations.map((conversation) => ({
    id: conversation.id,
    name: personOf(conversation.with).name,
    preview: conversation.preview,
    occurredAt: conversation.occurredAt,
    unread: conversation.unread,
    previewHidden: conversation.preview === "Hidden",
  }));
  return (
    <section aria-labelledby="style-guide-people" data-testid="section-people-directory">
      <h2 id="style-guide-people">People directory</h2>

      <PatternFrame id="people-grid" title="People grid" emptyState={<p>No people match. Clear filters to see everyone you can see.</p>}>
        <PeopleGrid people={people} />
      </PatternFrame>

      <PatternFrame id="org-chart" title="Organisation chart" emptyState={<p>An organisation with no units shows one box, and a level you may not see is not drawn at all.</p>}>
        <OrganisationChart tree={tree} selectedId={tree.children[0]?.id ?? tree.id} />
      </PatternFrame>

      <PatternFrame id="conversation-list" title="Conversation list" filledBy={["F-016", "F-018", "F-024"]} emptyState={<p>With no conversations, the list is empty and says so.</p>}>
        <ConversationList rows={rows} now={`${SAMPLE.referenceDate}T00:00:00.000Z`} />
      </PatternFrame>
    </section>
  );
}
