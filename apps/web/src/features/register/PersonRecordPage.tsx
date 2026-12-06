// A person's record page (F-014 FR-003, FR-005, FR-014, FR-016; contract register-screens-ui.md UI-02): the name and
// marks, Details, Owners (or "Responsible person" for an internal person), Roles seen, and the linked Commitments,
// Issues, Risks and Documents. No timeline and no assessment (F-016, F-025). A person the user may not open and one
// that does not exist show F-013's same not-found page, so the page never says which.
import type { ReactNode } from "react";
import { NotFoundRecord } from "../../shared/records/NotFoundRecord";
import { LinkedRecordsSection } from "./LinkedRecordsSection";
import { OwnersSection } from "./OwnersSection";
import { ReadStateView } from "./ReadStateView";
import { DetailsSection, RecordBadges, type DetailRow } from "./RecordFacts";
import type { PersonRecordView } from "./register-client";
import { recordPathOf } from "./register-paths";
import { useRegisterClient } from "./register-session";
import { RolesSeenSection } from "./RolesSeenSection";
import { InAppLink } from "../../shared/components/InAppLink";
import { useRegisterRead } from "./useRegisterRead";

function detailRows(person: PersonRecordView): DetailRow[] {
  const { details } = person;
  const organisation: ReactNode = person.organisation === null
    ? ""
    : <InAppLink path={recordPathOf("organisation", person.organisation.id)}>{person.organisation.name}</InAppLink>;
  return [
    { field: "givenName", label: "Given name", value: details.givenName },
    { field: "familyName", label: "Family name", value: details.familyName },
    { field: "positionTitle", label: "Position title", value: details.positionTitle },
    { field: "organisation", label: "Organisation", value: organisation },
    { field: "branch", label: "Branch", value: details.branch },
    { field: "workEmail", label: "Work email", value: details.workEmail },
    { field: "workPhone", label: "Work phone", value: details.workPhone },
    { field: "personType", label: "Person type", value: details.personType === "internal" ? "Our staff" : "External" },
  ];
}

/** The page's content once the person is read; the owner and archive actions are added by their tasks. */
export function PersonRecordContent({ person }: { person: PersonRecordView }) {
  const internal = person.details.personType === "internal";
  return (
    <article data-testid="person-page">
      <h2>{person.displayName ?? ""}</h2>
      <RecordBadges personStatus={person.details.personStatus} archived={person.archived} unverified={person.unverified} sensitivity={person.sensitivity} />
      <DetailsSection rows={detailRows(person)} masked={person.maskedFields} />
      {internal || person.owners === undefined ? (
        <section data-testid="responsible-person">
          <h3>Responsible person</h3>
          <p>{person.responsiblePerson?.displayName ?? "Not paired with a hub user yet."}</p>
        </section>
      ) : <OwnersSection owners={person.owners} />}
      <RolesSeenSection roles={person.rolesSeen} />
      <LinkedRecordsSection linked={person.linked} />
    </article>
  );
}

export function PersonRecordPage({ id }: { id: string }) {
  const client = useRegisterClient();
  const { state, tryAgain } = useRegisterRead(`person:${id}`, () => client.getPersonRecord(id));
  if (state.status === "failed" && state.kind === "not_found") return <NotFoundRecord />;
  return <ReadStateView state={state} tryAgain={tryAgain}>{(person) => <PersonRecordContent person={person} />}</ReadStateView>;
}
