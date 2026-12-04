// A value too long for its place (F-013 FR-037; edge case "a record name is longer than the header can show"): the
// screen shows it shortened with "…", a screen reader always gets the full value, and keyboard focus shows the full
// value on screen. No `title` tooltip is used, because a keyboard or touch user cannot open one.
import { useState } from "react";
import { VISUALLY_HIDDEN } from "./visually-hidden";

const ELLIPSIS = "…";

interface TruncatedTextProps {
  /** The full value. Shown as text. */
  text: string;
  /** How many characters fit in the place, before the "…". */
  maxCharacters: number;
}

/** A value shortened to fit, with the full value on focus and for a screen reader. */
export function TruncatedText({ text, maxCharacters }: TruncatedTextProps) {
  const [isFocused, setIsFocused] = useState(false);
  const isTooLong = text.length > maxCharacters;
  const shownText = isTooLong && !isFocused ? `${text.slice(0, maxCharacters)}${ELLIPSIS}` : text;

  return (
    <span
      data-testid="truncated-text"
      // Only a shortened value needs focus: it is the keyboard user's way to see the rest.
      tabIndex={isTooLong ? 0 : undefined}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
    >
      <span aria-hidden="true" data-testid="truncated-visible">
        {shownText}
      </span>
      <span style={VISUALLY_HIDDEN} data-testid="truncated-full">
        {text}
      </span>
    </span>
  );
}
