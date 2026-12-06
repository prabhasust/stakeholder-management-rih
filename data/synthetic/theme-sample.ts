// F-051 (FR-031): the `theme` block of the style-guide sample, for the "Use the theme" section. Invented text from the
// case list and one hub account's name; no answer-key value. The same inputs give the same bytes.
import type { ThemeSampleText } from "./families-items";

export interface ThemeSample extends ThemeSampleText {
  userDisplayName: string;
  donut: ThemeSampleText["donut"] & { total: number };
}

export function createThemeSample(text: ThemeSampleText, userDisplayName: string): ThemeSample {
  const total = text.donut.groups.reduce((sum, group) => sum + group.count, 0);
  return { userDisplayName, cards: text.cards, chips: text.chips, donut: { ...text.donut, total } };
}
