// F-027 T042 (FR-003; Q3): one line for each organisation, most interactions first (the backend's order). No person is
// listed or ranked.
import { Card } from "../../shared/theme-components/Card";
import { AreaEmpty, type AreaEmptyProps } from "./AreaEmpty";
import { FigureButton } from "./FigureButton";
import type { OpenFigure } from "./figures";
import type { Figure } from "./reports-client";

const MEASURES = [
  { measure: "stakeholders", heading: "Stakeholders", noun: "stakeholder" },
  { measure: "interactions", heading: "Interactions", noun: "interaction" },
  { measure: "commitments", heading: "Outstanding commitments", noun: "commitment" },
] as const;

/** The three figures of each organisation, from ids such as "key-relationships/org:<id>:interactions". */
function organisationsOf(figures: readonly Figure[]) {
  const organisations = new Map<string, { name: string; measures: Map<string, Figure> }>();
  for (const figure of figures) {
    const [, id, measure] = figure.figureId.split(":");
    const organisation = organisations.get(id) ?? { name: figure.label, measures: new Map<string, Figure>() };
    organisation.measures.set(measure, figure);
    organisations.set(id, organisation);
  }
  return [...organisations];
}

export function KeyRelationshipsArea(props: AreaEmptyProps & { figures: readonly Figure[]; onOpen: OpenFigure }) {
  const organisations = organisationsOf(props.figures);
  return (
    <Card title="Key relationships" icon="organisations">
      {organisations.length === 0 ? <AreaEmpty filtered={props.filtered} onClearFilters={props.onClearFilters} /> : (
        // A long list scrolls inside the card, so it takes focus to be scrolled by keyboard.
        <div className="list-table-wrap dashboard-scroll" tabIndex={0} role="group" aria-label="Organisations">
          <table className="list-table" aria-label="Key relationships">
            <thead>
              <tr>
                <th scope="col">Organisation</th>
                {MEASURES.map(({ heading }) => <th key={heading} scope="col">{heading}</th>)}
              </tr>
            </thead>
            <tbody>
              {organisations.map(([id, { name, measures }]) => (
                <tr key={id}>
                  <th scope="row">{name}</th>
                  {MEASURES.map(({ measure, noun }) => (
                    <td key={measure}><FigureButton figure={measures.get(measure)!} noun={noun} onOpen={props.onOpen} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
