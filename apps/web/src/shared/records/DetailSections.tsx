// The record page's detail sections (F-013 FR-016, FR-019, FR-022, FR-038): each section has a heading button that
// collapses and expands it (pointer, Enter or Space; `aria-expanded` says which), and its fields sit in two columns, or
// one on a narrow screen. A masked field shows MaskedValue. A field the screen marks editable, and the user may edit,
// can show a pencil action that the screen handles (the form, FR-022).
import { useId, useState, type ReactNode } from "react";
import { Icon } from "../components/Icon";
import { FieldValue, type FieldKind } from "./FieldValue";
import type { RecordView } from "./records-client";
import { TrendChart, type TrendPoint } from "./TrendChart";
import "./records.css";

export interface DetailField {
  field: string;
  label: string;
  kind?: FieldKind;
  editable?: boolean;
  required?: boolean;
  hint?: string;
}

export interface DetailSection {
  title: string;
  fields: readonly DetailField[];
  /** A series over time, drawn beside the fields. Leave it out when there is none: no chart is drawn then (FR-058). */
  series?: { label: string; points: readonly TrendPoint[] };
}

interface DetailSectionsProps {
  record: RecordView;
  sections: readonly DetailSection[];
  /** One column instead of two (narrow screens). */
  narrow: boolean;
  /** What a field shows instead of its value, when the screen has something to put there (an in-place edit). */
  fieldContent?: (field: DetailField) => ReactNode | undefined;
}

export function DetailSections({ record, sections, narrow, fieldContent }: DetailSectionsProps) {
  return (
    <>
      {sections.map((section) => (
        <OneSection key={section.title} record={record} section={section} narrow={narrow} fieldContent={fieldContent} />
      ))}
    </>
  );
}

function OneSection({ record, section, narrow, fieldContent }: { record: RecordView; section: DetailSection; narrow: boolean; fieldContent?: DetailSectionsProps["fieldContent"] }) {
  const [expanded, setExpanded] = useState(true);
  // What the live region says after a change; empty until the first one, so nothing is read when the page opens.
  const [announcement, setAnnouncement] = useState("");
  const contentId = useId();

  function toggle() {
    setAnnouncement(`${section.title} ${expanded ? "collapsed" : "expanded"}`);
    setExpanded(!expanded);
  }

  return (
    <section data-testid="detail-section" className="detail-section">
      <h3>
        {/* A native button: Enter and Space press it, so the keys need no code of their own. */}
        <button type="button" className="section-toggle" aria-expanded={expanded} aria-controls={contentId} data-testid="detail-section-toggle" onClick={toggle}>
          <Icon name={expanded ? "expand" : "collapse"} />{section.title}
        </button>
      </h3>
      <p role="status" className="visually-hidden">{announcement}</p>
      <div className="detail-section-body" hidden={!expanded}>
        <dl id={contentId} className={narrow ? "detail-fields is-narrow" : "detail-fields"}>
          {section.fields.map((field) => (
            <div key={field.field} data-testid="detail-field" className="detail-field">
              <dt>{field.label}</dt>
              <dd>{fieldContent?.(field) ?? <FieldValue record={record} field={field.field} kind={field.kind} />}</dd>
            </div>
          ))}
        </dl>
        {section.series !== undefined && <TrendChart label={section.series.label} points={section.series.points} />}
      </div>
    </section>
  );
}
