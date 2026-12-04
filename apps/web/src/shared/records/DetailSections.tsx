// The record page's detail sections (F-013 FR-016, FR-019, FR-022, FR-038): each section has a heading button that
// collapses and expands it (pointer, Enter or Space; `aria-expanded` says which), and its fields sit in two columns, or
// one on a narrow screen. A masked field shows MaskedValue. A field the screen marks editable, and the user may edit,
// can show a pencil action that the screen handles (the form, FR-022).
import { useId, useState, type ReactNode } from "react";
import { FieldValue, type FieldKind } from "./FieldValue";
import type { RecordView } from "./records-client";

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
  const contentId = useId();
  return (
    <section data-testid="detail-section">
      <h3 style={{ margin: "var(--space-1) 0" }}>
        <button type="button" aria-expanded={expanded} aria-controls={contentId} data-testid="detail-section-toggle" onClick={() => setExpanded(!expanded)}>
          <span aria-hidden="true">{expanded ? "▾ " : "▸ "}</span>{section.title}
        </button>
      </h3>
      <dl id={contentId} hidden={!expanded} style={{ display: expanded ? "grid" : "none", gridTemplateColumns: narrow ? "1fr" : "repeat(2, minmax(0, 1fr))", gap: "var(--space-1) var(--space-2)", margin: 0 }}>
        {section.fields.map((field) => (
          <div key={field.field} data-testid="detail-field" style={{ minWidth: 0, overflowWrap: "anywhere" }}>
            <dt style={{ fontWeight: "bold" }}>{field.label}</dt>
            <dd style={{ margin: 0 }}>{fieldContent?.(field) ?? <FieldValue record={record} field={field.field} kind={field.kind} />}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
