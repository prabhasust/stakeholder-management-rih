// "People and role context" (F-018 FR-007, FR-014, FR-044): the matched people with a role each (F-016's people block),
// then the addresses the hub does not know, with "Add person" for a role that may add one. "Add person" opens the
// register's own form in a dialog, and the new person joins the review.
import { useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { useMayCreate } from "../../shared/records/useMayCreate";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { PeopleGrid, type PersonRow } from "../interactions/PeopleGrid";
import { PersonForm } from "../register/PersonForm";
import type { ReferenceChoice } from "../register/useRegisterChoices";
import { AI_WORDS } from "./ai/ai-capture-messages";
import type { CaptureReviewView, ProposedPerson } from "./capture-client";
import { REVIEW_WORDS } from "./capture-messages";

interface PeopleSectionProps {
  review: CaptureReviewView;
  rows: readonly PersonRow[];
  onChange: (rows: PersonRow[]) => void;
  roles: readonly ReferenceChoice[] | undefined;
  error?: string;
  /** F-020 AIC-13: names the AI found that match no person the user may open. Plain text, no action. */
  aiNotKnownNames?: readonly string[];
}

/** The first word as the given name and the rest as the family name. A name that is only an address starts empty. */
function formStartOf(person: ProposedPerson) {
  const words = person.displayName.includes("@") ? [] : person.displayName.trim().split(/\s+/);
  const givenName = words.length > 1 ? words[0] : "";
  return { givenName, familyName: words.slice(givenName === "" ? 0 : 1).join(" "), workEmail: person.address };
}

export function PeopleSection({ review, rows, onChange, roles, error, aiNotKnownNames = [] }: PeopleSectionProps) {
  const mayAddPeople = useMayCreate();
  const [adding, setAdding] = useState<ProposedPerson | undefined>(undefined);
  const [added, setAdded] = useState<readonly string[]>([]);
  const unmatched = review.people.filter((person) => person.personId === undefined && !added.includes(person.address));
  const notListed = review.notListedCount ?? 0;

  function join(person: ProposedPerson, created: { id: string; displayName: string }) {
    onChange([...rows, { key: created.id, personId: created.id, displayName: created.displayName, personType: "external", roleId: "" }]);
    setAdded([...added, person.address]);
    setAdding(undefined);
  }

  return (
    <div className="capture-people">
      <PeopleGrid
        rows={rows} onChange={onChange} roles={roles} error={error}
        title={REVIEW_WORDS.peopleTitle} searchLabel={REVIEW_WORDS.addSomeone}
      />
      {unmatched.length > 0 && (
        <ul className="capture-unmatched">
          {unmatched.map((person) => (
            <li key={person.address}>
              <span>
                <strong>{person.displayName}</strong>
                {person.displayName !== person.address && ` · ${person.address}`}
                <span className="capture-note">{REVIEW_WORDS.notKnown}</span>
              </span>
              {/* An address several people share, or a colleague's, is not offered: adding it would make a second record. */}
              {mayAddPeople && person.match === "not_known" && <SecondaryButton label={REVIEW_WORDS.addPerson} onClick={() => setAdding(person)} />}
            </li>
          ))}
        </ul>
      )}
      {aiNotKnownNames.length > 0 && (
        <div>
          <p className="capture-note">{AI_WORDS.notKnownHeading}</p>
          <ul className="capture-unmatched" aria-label={AI_WORDS.notKnownHeading}>
            {/* Names only, as text: no record is made from them (FR-005). */}
            {aiNotKnownNames.map((name) => <li key={name}>{name}</li>)}
          </ul>
        </div>
      )}
      {notListed > 0 && <p role="status">{REVIEW_WORDS.peopleNotListed(notListed)}</p>}
      {adding !== undefined && (
        <ModalCard labelledBy="capture-add-person" testId="capture-add-person" onClose={() => setAdding(undefined)}>
          <h2 id="capture-add-person" className="section-title">{REVIEW_WORDS.addPerson}</h2>
          <PersonForm inDialog={{ initial: formStartOf(adding), onCreated: (created) => join(adding, created), onCancel: () => setAdding(undefined) }} />
        </ModalCard>
      )}
    </div>
  );
}
