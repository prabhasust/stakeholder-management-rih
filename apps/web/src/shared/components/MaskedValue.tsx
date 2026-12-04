// What a field or key fact shows when the backend has masked it for this user (F-013 FR-019; FS-ACC-05): a lock, the
// word "Hidden" and a sentence saying why, never an empty value. It takes no value at all: the real value never
// reaches the browser, so there is nothing here that could show it.
import { Icon } from "./Icon";

/** The masked-field words (spec A-04); the client may change them as settings. */
export const MASKED_FIELD_WORD = "Hidden";
export const MASKED_FIELD_SENTENCE = "You don't have access to this field.";

/** A masked field: lock icon, "Hidden" and the reason in words. */
export function MaskedValue() {
  return (
    <span data-testid="masked-value">
      <Icon name="lock" />
      <span>{MASKED_FIELD_WORD}</span> <span>{MASKED_FIELD_SENTENCE}</span>
    </span>
  );
}
