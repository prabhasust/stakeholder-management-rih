// The 1 to 5 choices of likelihood and consequence, each with words (F-023 UI-02). The words only say which end is
// which: the client's own scale names are not part of this feature.
import type { Choice } from "../../shared/theme-components/form-fields";

const WORDS = ["lowest", "low", "middle", "high", "highest"];

export const scaleWords = (value: number) => `${value} (${WORDS[value - 1] ?? ""})`;

export const SCALE_CHOICES: readonly Choice[] = WORDS.map((_word, index) => ({ value: String(index + 1), label: scaleWords(index + 1) }));
