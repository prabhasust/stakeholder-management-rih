// The card of FS §9.5 (F-013 FR-035): a title, one sentence, a metadata row and an Open link. The list building block
// uses it for the cards view (FR-008). Every value is shown as text, never as markup (FR-037).
import type { CSSProperties } from "react";
import { InAppLink } from "./InAppLink";

const CARD_STYLE: CSSProperties = {
  padding: "var(--space-2)",
  marginBottom: "var(--space-2)",
  background: "var(--color-surface-alt)",
  borderRadius: "var(--radius-card)",
};

const METADATA_STYLE: CSSProperties = { color: "var(--color-text-muted)" };

// Keeps the metadata facts apart on one line.
const METADATA_SEPARATOR = " · ";

interface CardProps {
  /** The record's name. Shown as text. */
  title: string;
  /** One sentence about the record. */
  sentence: string;
  /** Short facts for the metadata row, for example the record type and "Updated 27 Nov 2026". */
  metadata: readonly string[];
  /** The hub address the Open link goes to, for example the record page. */
  openPath: string;
}

/** One record shown as a card. */
export function Card({ title, sentence, metadata, openPath }: CardProps) {
  return (
    <article style={CARD_STYLE}>
      <h3>{title}</h3>
      <p>{sentence}</p>
      {metadata.length > 0 && <p style={METADATA_STYLE}>{metadata.join(METADATA_SEPARATOR)}</p>}
      {/* Every card has an Open link, so its accessible name also says which record it opens. */}
      <InAppLink path={openPath} accessibleName={`Open ${title}`}>
        Open
      </InAppLink>
    </article>
  );
}
