// Text with some parts highlighted (F-020 T039, FR-007; design-system.md 12.5). Used for the original of a capture item,
// to show which parts the AI's summary used. The text is always rendered as text (React escapes it), never as HTML.
import "./highlighted-text.css";

export interface TextSpan {
  /** Character offsets into `text`: `start` is included, `end` is not. */
  start: number;
  end: number;
}

/**
 * The spans that lie inside the text, in order, with overlapping ones joined. A span that is not whole numbers, is empty
 * or runs outside the text is dropped: the screen shows only what it can show exactly (T-SRC-01).
 */
export function usableSpans(text: string, spans: readonly TextSpan[]): TextSpan[] {
  const inside = spans.filter((span) => Number.isInteger(span.start) && Number.isInteger(span.end)
    && span.start >= 0 && span.start < span.end && span.end <= text.length);
  const joined: TextSpan[] = [];
  for (const span of [...inside].sort((a, b) => a.start - b.start)) {
    const last = joined[joined.length - 1];
    if (last !== undefined && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else joined.push({ ...span });
  }
  return joined;
}

interface HighlightedTextProps {
  text: string;
  spans: readonly TextSpan[];
}

export function HighlightedText({ text, spans }: HighlightedTextProps) {
  const parts: Array<string | { marked: string; at: number }> = [];
  let from = 0;
  for (const span of usableSpans(text, spans)) {
    if (span.start > from) parts.push(text.slice(from, span.start));
    parts.push({ marked: text.slice(span.start, span.end), at: span.start });
    from = span.end;
  }
  if (from < text.length) parts.push(text.slice(from));
  return (
    <span className="highlighted-text">
      {parts.map((part) => (typeof part === "string" ? part : <mark key={part.at} data-testid="highlight">{part.marked}</mark>))}
    </span>
  );
}
