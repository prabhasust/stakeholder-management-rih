// The People section of an organisation's page (F-014 FR-004; UI-03): the people of the organisation and of its
// units the user may open, each with its unit, a page at a time. If the people door fails (503 outside simulated mode
// until OI-F014-01), the section shows F-013's read message and the rest of the page still shows.
import { useState } from "react";
import { EmptyState } from "../../shared/shell/EmptyState";
import { ListExport } from "../migration/ListExport";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { ReadStateView } from "./ReadStateView";
import { useRegisterClient } from "./register-session";
import { StakeholderCards } from "./StakeholderCards";
import { useRegisterRead } from "./useRegisterRead";

export function OrganisationPeople({ organisationId }: { organisationId: string }) {
  const client = useRegisterClient();
  // The cursor of each page after the first, so Previous can go back.
  const [cursors, setCursors] = useState<string[]>([]);
  const cursor = cursors.at(-1);
  const { state, tryAgain } = useRegisterRead(`people:${organisationId}:${cursor ?? ""}`, () => client.listOrganisationPeople(organisationId, { cursor }));
  return (
    <section data-testid="organisation-people">
      <h3>People</h3>
      {/* F-033 CR-F033-04 B: the people of this organisation (and its units), exported with the organisation as the filter. */}
      <ListExport listId="organisation-people" query={{ filters: { organisation: organisationId } }} />
      <ReadStateView state={state} tryAgain={tryAgain}>
        {(page) => page.cards.length === 0 ? <EmptyState text="No people are listed here yet." action={null} /> : (
          <>
            <StakeholderCards cards={page.cards} view="cards" />
            <ListPager
              words={showingWords(cursors.length + 1, page.pageSize, page.cards.length)}
              hasPrevious={cursors.length > 0}
              hasNext={page.nextCursor !== undefined}
              onPrevious={() => setCursors(cursors.slice(0, -1))}
              onNext={() => setCursors([...cursors, page.nextCursor!])}
            />
          </>
        )}
      </ReadStateView>
    </section>
  );
}
