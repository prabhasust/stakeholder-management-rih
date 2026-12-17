// F-025 T070 (FR-012, FR-020, FR-024, NFR-UX-04, NFR-UX-05; contracts/relationship-screens-ui.md UI-02; design-system.md 12.6):
// the priority map. Interest runs across and power up, each 1 to 5. Every point is a round button at its place, drawn in one of
// five sizes by `urgencyStep`, with the status of its first member beside it in icon and word, and "and N more" when the place is
// shared. Arrow keys move between points in priority order. One person opens their page; a shared place opens a panel of its
// people, over the page at every width (owner, 16 Dec 2026: beside the map it fell below the fold, so a click seemed to do
// nothing), and closing it puts focus back on the point. The table twin holds the same content; under 768 px it is shown
// first. Nothing here works out a place or a size.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { RELATIONSHIP_STATUS_TONES } from "../../shared/components/status-tones";
import { DetailPanel } from "../../shared/theme-components/DetailPanel";
import { useMediaQuery } from "../../shared/theme-components/useMediaQuery";
import { RelationshipMasked, RelationshipSettingsMissing } from "./RelationshipMasked";
import { PriorityMapTable } from "./PriorityMapTable";
import type { MapPoint, PriorityMapView } from "./relationship-client";
import { RELATIONSHIP_WORDS } from "./relationship-messages";
import { listFilteredByPlace, stakeholderPathOf } from "./relationship-paths";
import "./relationships.css";

/** A shared place lists this many people; more are reached through the list filtered by that power and interest. */
const PANEL_LIMIT = 20;
const STEPS = [1, 2, 3, 4, 5] as const;
/** One empty cell per power and interest pair, for the faint lines behind the points. */
const CELLS = STEPS.flatMap((power) => STEPS.map((interest) => `${power}-${interest}`));
const NARROW_BELOW = 768;
const NARROW = `(max-width: ${NARROW_BELOW - 1}px)`;

const first = (point: MapPoint) => point.members[0];
const priorityOf = (point: MapPoint) => Math.min(...point.members.map((member) => member.position));

/** The point's accessible name (UI-02). */
export function pointName(point: MapPoint): string {
  if (point.count > 1) return `${point.count} stakeholders at power ${point.power}, interest ${point.interest}`;
  const only = first(point);
  return `${only.stakeholder.name}, power ${point.power}, interest ${point.interest}, urgency ${point.urgencyStep}, Relationship status ${RELATIONSHIP_STATUS_TONES[only.relationshipStatus].word}`;
}

function SharedPointPanel({ point, onClose }: { point: MapPoint; onClose: () => void }) {
  const shown = point.members.slice(0, PANEL_LIMIT);
  return (
    <DetailPanel label={`Stakeholders at power ${point.power}, interest ${point.interest}`} overlay backWords="Back to the map" onClose={onClose}>
      <h3>{point.count} stakeholders at power {point.power}, interest {point.interest}</h3>
      <ul data-testid="priority-map-panel">
        {shown.map((member) => (
          <li key={`${member.stakeholder.kind}-${member.stakeholder.id}`}>
            <InAppLink path={stakeholderPathOf(member.stakeholder)}>{member.stakeholder.name}</InAppLink>{" "}
            {RELATIONSHIP_STATUS_TONES[member.relationshipStatus].word}
          </li>
        ))}
      </ul>
      {point.members.length > PANEL_LIMIT && (
        <InAppLink path={listFilteredByPlace(point.power, point.interest)}>See all {point.count} in the list</InAppLink>
      )}
    </DetailPanel>
  );
}

function Plot({ points, onOpen }: { points: readonly MapPoint[]; onOpen: (point: MapPoint) => void }) {
  const ordered = [...points].sort((one, other) => priorityOf(one) - priorityOf(other));
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const [active, setActive] = useState(0);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = Math.min(ordered.length - 1, Math.max(0, index + step));
    setActive(next);
    buttons.current[next]?.focus();
  }

  return (
    <div className="priority-map" role="group" aria-label="Priority map: interest across, power up" data-testid="priority-map">
      {/* Faint lines at each step of power and interest, drawn as cell borders (the design bans gradients). */}
      <div className="priority-map-cells" aria-hidden="true">{CELLS.map((cell) => <span key={cell} />)}</div>
      {ordered.map((point, index) => {
        const lead = first(point);
        const { icon, word } = RELATIONSHIP_STATUS_TONES[lead.relationshipStatus];
        return (
          <div key={`${point.power}-${point.interest}`} className="priority-map-spot" data-power={point.power} data-interest={point.interest}>
            <button
              type="button" className="priority-map-point" data-step={point.urgencyStep} data-testid="priority-map-point"
              ref={(element) => { buttons.current[index] = element; }}
              tabIndex={index === active ? 0 : -1}
              aria-label={pointName(point)}
              onFocus={() => setActive(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
              onClick={() => onOpen(point)}
            >
              {point.count > 1 ? point.count : null}
            </button>
            <span className="priority-map-marker" aria-hidden="true">
              <Icon name={icon} />{word}{point.count > 1 ? ` and ${point.count - 1} more` : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Legend() {
  return (
    <ul className="priority-map-legend" aria-label="Size of a point" data-testid="priority-map-legend">
      {STEPS.map((step) => (
        <li key={step}><span className="priority-map-point priority-map-sample" data-step={step} aria-hidden="true" /> Urgency {step}</li>
      ))}
    </ul>
  );
}

export function PriorityMap({ view, onOpenSingle }: { view: PriorityMapView; onOpenSingle: (path: string) => void }) {
  const narrow = useMediaQuery(NARROW);
  const [table, setTable] = useState<boolean | undefined>(undefined);
  const [opened, setOpened] = useState<MapPoint | undefined>(undefined);
  const openedFrom = useRef<HTMLElement | null>(null);
  // Focus goes back once the panel has gone: while the modal panel is open, nothing behind it can take focus.
  useEffect(() => {
    if (opened !== undefined || openedFrom.current === null) return;
    openedFrom.current.focus();
    openedFrom.current = null;
  }, [opened]);
  if (!view.assessmentAccess) return <RelationshipMasked />;
  if (!view.settingsReady) return <RelationshipSettingsMissing />;

  // Under 768 px the table is shown first; the toggle then shows the map.
  const showTable = table ?? narrow;
  const open = (point: MapPoint) => {
    if (point.count === 1) return onOpenSingle(stakeholderPathOf(first(point).stakeholder));
    // The point that opened the panel, so focus can go back to it when the panel closes.
    openedFrom.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpened(point);
  };

  return (
    // Owner, 15 Dec 2026: a panel with its name and the table switch in a band, as the list has; the plot with its key beside it.
    <section aria-labelledby="priority-map-heading" data-testid="priority-map-view" className="theme-card band-card relationship-list flush-table">
      <div className="relationship-list-head compact-buttons">
        <span className="icon-chip icon-alone" aria-hidden="true"><Icon name="map" /></span>
        <h2 id="priority-map-heading" className="relationship-list-title">Priority map ({view.total ?? view.points.reduce((sum, point) => sum + point.count, 0)})</h2>
        {view.points.length > 0 && <SecondaryButton label={showTable ? "Show as a map" : "Show as a table"} onClick={() => setTable(!showTable)} />}
      </div>
      {view.complete === false && <p role="status" className="relationship-list-note">{RELATIONSHIP_WORDS.M10}</p>}
      {view.points.length === 0 ? <p className="relationship-list-note">{RELATIONSHIP_WORDS.M09}</p> : (
        showTable ? <PriorityMapTable points={view.points} /> : (
          <div className="relationship-map-body">
            <div className="relationship-map-plot">
              <Plot points={view.points} onOpen={open} />
              <div className="priority-map-axis" data-testid="priority-map-axis">
                <span>Interest: 1 (low)</span><span>2</span><span>3</span><span>4</span><span>5 (high)</span>
              </div>
            </div>
            <div className="relationship-map-key">
              <p className="priority-map-axis">Power, from 1 (low) at the bottom to 5 (high) at the top.</p>
              <Legend />
            </div>
          </div>
        )
      )}
      {opened !== undefined && <SharedPointPanel point={opened} onClose={() => setOpened(undefined)} />}
    </section>
  );
}
