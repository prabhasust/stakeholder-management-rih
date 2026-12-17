// F-025 T076 (FR-013, FR-019, FR-020, FR-024; contracts/relationship-screens-ui.md UI-02, UI-05): the heat map screen. The grid
// and its table twin (under 768 px the table first), the role and owner filters, and a panel listing the people of a chosen cell,
// each a link. The counts are the backend's; this screen adds nothing up. A caller without the profile sees M-07 only.
// The panel opens over the page at every width (owner, 16 Dec 2026: beside the grid it fell below the fold, so a click seemed
// to do nothing), and closing it puts focus back on the cell it came from.
import { useEffect, useRef, useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { RELATIONSHIP_STATUS_TONES } from "../../shared/components/status-tones";
import { DetailPanel } from "../../shared/theme-components/DetailPanel";
import { Page } from "../../shared/theme-components/Page";
import { useMediaQuery } from "../../shared/theme-components/useMediaQuery";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import { HeatMapGrid, type HeatCellChoice } from "./HeatMapGrid";
import { HeatMapTable } from "./HeatMapTable";
import { peopleWords } from "./heat-map-words";
import { NO_FILTERS, PriorityFilterBar, type PriorityFilterState } from "./PriorityFilterBar";
import { RelationshipMasked } from "./RelationshipMasked";
import { RelationshipControls } from "./RelationshipTabs";
import type { HeatMapView, PeoplePage } from "./relationship-client";
import { RELATIONSHIP_WORDS } from "./relationship-messages";
import { stakeholderPathOf } from "./relationship-paths";
import { useRelationshipClient } from "./relationship-session";
import "./relationships.css";

const NARROW_BELOW = 768;
const NARROW = `(max-width: ${NARROW_BELOW - 1}px)`;

/** The people of one chosen cell, read when the panel opens. */
export function HeatCellPeople({ choice, load, onClose }: {
  choice: HeatCellChoice; load: () => Promise<PeoplePage>; onClose: () => void;
}) {
  const { state, tryAgain } = useRegisterRead(`${choice.row.organisation.id}:${choice.column}`, load);
  const label = `${choice.row.organisation.name}, ${RELATIONSHIP_STATUS_TONES[choice.column].word}: ${peopleWords(choice.count)}`;
  return (
    <DetailPanel label={label} overlay backWords="Back to the heat map" onClose={onClose}>
      <h3>{label}</h3>
      <ReadStateView state={state} tryAgain={tryAgain}>
        {(page) => (
          <>
            {page.people.length === 0 ? <p>{peopleWords(0)}</p> : (
              <ul data-testid="heat-cell-people">
                {page.people.map((person) => <li key={person.id}><InAppLink path={stakeholderPathOf(person)}>{person.name}</InAppLink></li>)}
              </ul>
            )}
            {page.complete === false && <p role="status">{RELATIONSHIP_WORDS.M10}</p>}
          </>
        )}
      </ReadStateView>
    </DetailPanel>
  );
}

/** The heat map for a read view: grid or table, and the panel of a chosen cell. */
export function HeatMapBody({ view, loadPeople }: { view: HeatMapView; loadPeople: (choice: HeatCellChoice) => Promise<PeoplePage> }) {
  const narrow = useMediaQuery(NARROW);
  const [table, setTable] = useState<boolean | undefined>(undefined);
  const [chosen, setChosen] = useState<HeatCellChoice | undefined>(undefined);
  const chosenFrom = useRef<HTMLElement | null>(null);
  // Focus goes back once the panel has gone: while the modal panel is open, nothing behind it can take focus.
  useEffect(() => {
    if (chosen !== undefined || chosenFrom.current === null) return;
    chosenFrom.current.focus();
    chosenFrom.current = null;
  }, [chosen]);
  const choose = (choice: HeatCellChoice) => {
    chosenFrom.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setChosen(choice);
  };
  if (!view.assessmentAccess) return <RelationshipMasked />;
  const showTable = table ?? narrow;
  return (
    <section aria-labelledby="heat-map-heading" data-testid="heat-map" className="compact-buttons">
      <h2 id="heat-map-heading">Heat map</h2>
      {view.complete === false && <p role="status">{RELATIONSHIP_WORDS.M10}</p>}
      {view.rows.length === 0 ? <p>{RELATIONSHIP_WORDS.M09}</p> : (
        <>
          <SecondaryButton label={showTable ? "Show as a grid" : "Show as a table"} onClick={() => setTable(!showTable)} />
          {showTable ? <HeatMapTable rows={view.rows} /> : <HeatMapGrid rows={view.rows} onChoose={choose} />}
        </>
      )}
      {chosen !== undefined && (
        <HeatCellPeople choice={chosen} load={() => loadPeople(chosen)} onClose={() => setChosen(undefined)} />
      )}
    </section>
  );
}

export function HeatMapPage() {
  const client = useRelationshipClient();
  const [filters, setFilters] = useState<PriorityFilterState>(NO_FILTERS);
  const query = { owner: filters.owner?.id, role: filters.role };
  const { state, tryAgain } = useRegisterRead(JSON.stringify(query), () => client.getHeatMap(query));
  return (
    <Page description="How many people have each relationship status, by organisation.">
      <RelationshipControls current="heat-map">
        <PriorityFilterBar value={filters} onChange={setFilters} fields={["owner", "role"]} />
      </RelationshipControls>
      <ReadStateView state={state} tryAgain={tryAgain}>
        {(view) => (
          <HeatMapBody
            view={view}
            loadPeople={(choice) => client.listHeatMapCell({ organisation: choice.row.organisation.id, column: choice.column, ...query })}
          />
        )}
      </ReadStateView>
    </Page>
  );
}
