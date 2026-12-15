// The record page's header (F-013 FR-016, FR-018, FR-037; design reference §5): initials, the record's name (shortened
// when long, full on focus and for a screen reader), its type, its status as icon and word, at most four key facts, and
// for a Sensitive or Ministerial – restricted record the sensitivity badge with its lock.
import { useId, useRef, useState, type ReactNode } from "react";
import { Avatar } from "../components/Avatar";
import { Icon, type IconName } from "../components/Icon";
import { InAppLink } from "../components/InAppLink";
import { MaskedValue } from "../components/MaskedValue";
import { PrimaryButton } from "../components/PrimaryButton";
import { StatusChip } from "../components/StatusChip";
import { StatusPill } from "../components/StatusPill";
import { workStatusTone, type StatusTone } from "../components/status-tones";
import { initialsOf } from "../components/initials";
import { TruncatedText } from "../components/TruncatedText";
import { TrustStrip } from "../components/TrustStrip";
import { FieldValue, type FieldKind } from "./FieldValue";
import type { RecordView, TrustFacts } from "./records-client";
import "./records.css";

/** The most facts a header shows (FR-016). */
export const MOST_HEADER_FACTS = 4;
/** How much of a name fits the header before it is shortened. */
const NAME_PLACE = 80;

export interface HeaderFact {
  field: string;
  label: string;
  kind?: FieldKind;
}

/** "in-progress" as "In progress": the stored word, readable. */
export function statusWord(stored: string): string {
  const spaced = stored.replace(/[-_]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

interface Action {
  label: string;
  run: () => void;
}

interface TitleRowProps {
  /** The list the record came from, for the back link: "Stakeholders". */
  listName: string;
  listPath: string;
  name: string;
  /** The record's type in words: "Person". */
  typeLabel: string;
  /** The view's one primary action. Leave it out (do not disable it) when the role allows none. */
  primaryAction?: Action;
  /** The rest of the actions, shown in a menu. No menu is drawn when there are none. */
  moreActions?: readonly Action[];
}

/**
 * A record's actions: at most one primary button and a "More actions" menu. Shared by the title row and by a page that
 * puts its actions in its header card (design-system.md 12.1).
 */
export function RecordActions({ primaryAction, moreActions = [] }: Pick<TitleRowProps, "primaryAction" | "moreActions">) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);
  return (
    <>
      {primaryAction !== undefined && <PrimaryButton label={primaryAction.label} onClick={primaryAction.run} />}
      {moreActions.length > 0 && (
        <div className="more-actions">
          <button ref={menuButton} type="button" className="button-secondary" aria-haspopup="menu" aria-expanded={menuOpen} aria-controls={menuId} onClick={() => setMenuOpen(!menuOpen)}>
            More actions
          </button>
          {menuOpen && (
            <ul role="menu" id={menuId} className="panel-list">
              {moreActions.map((action) => (
                <li key={action.label} role="none">
                  <button type="button" role="menuitem" onClick={() => {
                    // The item leaves the page with the menu, so focus moves to the menu's button first: a dialog
                    // the action opens then has somewhere to give focus back to.
                    menuButton.current?.focus();
                    setMenuOpen(false);
                    action.run();
                  }}>{action.label}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

/**
 * The title row (UI-20, FR-053): a back link, the name, the type in words, at most one primary button and a "More actions"
 * menu. There is no lock icon here: sensitivity is shown by the trust strip in the band, never in the title.
 */
export function TitleRow({ listName, listPath, name, typeLabel, primaryAction, moreActions }: TitleRowProps) {
  return (
    <div className="title-row" data-testid="title-row">
      <InAppLink path={listPath}>{`Back to ${listName}`}</InAppLink>
      <div className="title-row-main">
        <h2 className="title-row-name" data-testid="record-name"><TruncatedText text={name} maxCharacters={NAME_PLACE} /></h2>
        <span data-testid="record-type">{typeLabel}</span>
        <RecordActions primaryAction={primaryAction} moreActions={moreActions} />
      </div>
    </div>
  );
}

/** One highlight fact of the band. A masked one shows "Hidden" with the lock; it never carries the value. */
export interface BandFact {
  label: string;
  content?: ReactNode;
  masked?: boolean;
}

/** The labels of what the band is showing now, so a highlight fact with one of them would only repeat it (DEC-F050-03). */
function labelsShownBy(band: { positionTitle?: string; organisation?: unknown; status?: unknown; owners: readonly string[] }): string[] {
  const labels = ["Name"];
  if (band.positionTitle !== undefined) labels.push("Position", "Position title");
  if (band.organisation !== undefined) labels.push("Organisation");
  if (band.status !== undefined) labels.push("Status");
  if (band.owners.length > 0) labels.push("Owner", "Owners");
  return labels;
}

interface HeaderBandProps {
  name: string;
  positionTitle?: string;
  organisation?: { name: string; path: string };
  status?: { tone: StatusTone; word: string };
  owners?: readonly string[];
  sensitivity: string;
  trust: TrustFacts;
  facts: readonly BandFact[];
  /** For a record that is not a person: a type icon in place of the avatar. */
  typeIcon?: IconName;
}

/** The header band (UI-21, FR-023): avatar or type icon, the facts about who it is, the trust strip, and up to 4 highlights. */
export function HeaderBand({ name, positionTitle, organisation, status, owners = [], sensitivity, trust, facts, typeIcon }: HeaderBandProps) {
  const alreadyShown = labelsShownBy({ positionTitle, organisation, status, owners });
  const highlights = facts.filter((fact) => !alreadyShown.includes(fact.label)).slice(0, MOST_HEADER_FACTS);
  return (
    <section className="header-band" data-testid="header-band" aria-label={`About ${name}`}>
      <div className="header-band-who">
        {typeIcon === undefined ? <Avatar name={name} besideName /> : <span className="avatar"><Icon name={typeIcon} /></span>}
        <div>
          <p className="header-band-name">{name}</p>
          {positionTitle !== undefined && <p className="header-band-line">{positionTitle}</p>}
          {organisation !== undefined && <p className="header-band-line"><InAppLink path={organisation.path}>{organisation.name}</InAppLink></p>}
          <p className="header-band-line">
            {status !== undefined && <StatusPill tone={status.tone} word={status.word} />}
            {owners.length > 0 && <span>{owners.length === 1 ? "Owner" : "Owners"}: {owners.join(", ")}</span>}
          </p>
        </div>
      </div>
      <TrustStrip sensitivity={sensitivity} trust={trust} />
      {highlights.length > 0 && (
        <dl className="record-header-facts">
          {highlights.map((fact) => (
            <div key={fact.label} data-testid="record-fact" className="record-header-fact">
              <dt>{fact.label}:</dt>
              <dd>{fact.masked === true ? <MaskedValue /> : fact.content}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

interface RecordHeaderProps {
  /** `trust` may be absent: a screen whose read gives no trust facts shows no strip (F-016: an interaction's page). */
  record: Omit<RecordView, "trust"> & Partial<Pick<RecordView, "trust">>;
  /** The record's type in words: "Issue". */
  typeLabel: string;
  statusField?: string;
  facts: readonly HeaderFact[];
  /** A symbol for the kind of record, in place of the name's initials (F-016 UI-01). Not read out: the type word says it. */
  icon?: ReactNode;
  /** Marks after the status, for a screen with no trust strip to carry them (F-016: the sensitivity badge). */
  marks?: ReactNode;
}

export function RecordHeader({ record, typeLabel, statusField, facts, icon, marks }: RecordHeaderProps) {
  const name = record.displayName ?? typeLabel;
  const status = statusField === undefined || record.maskedFields.includes(statusField) ? undefined : record.fields[statusField];
  return (
    <header data-testid="record-header" className="record-header">
      <span data-testid="record-icon" aria-hidden="true" className="avatar">
        {icon ?? (initialsOf(name) || "•")}
      </span>
      <div className="record-header-body">
        <h2 data-testid="record-name" className="record-header-name"><TruncatedText text={name} maxCharacters={NAME_PLACE} /></h2>
        <p className="record-header-line">
          <span data-testid="record-type">{typeLabel}</span>
          {typeof status === "string" && status !== "" && (
            <span data-testid="record-status"><StatusChip tone={workStatusTone(status)} word={statusWord(status)} /></span>
          )}
          {marks}
        </p>
        {facts.length > 0 && (
          <dl className="record-header-facts">
            {facts.slice(0, MOST_HEADER_FACTS).map((fact) => (
              <div key={fact.field} data-testid="record-fact" className="record-header-fact">
                <dt>{fact.label}:</dt>
                <dd><FieldValue record={record} field={fact.field} kind={fact.kind} /></dd>
              </div>
            ))}
          </dl>
        )}
        {/* The trust strip takes the place of the old sensitivity badge: sensitivity is its first part (FR-017). */}
        {record.trust !== undefined && <TrustStrip sensitivity={record.sensitivity} trust={record.trust} />}
      </div>
    </header>
  );
}
