// F-027: the fixed words and date forms of the dashboards (data-model sections 1 and 2.5; FS section 9.6).

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "3 Mar 2026" for the day "2026-03-03". */
export function dayInWords(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return `${date} ${MONTHS[month - 1].slice(0, 3)} ${year}`;
}

/** "March 2026" for the month "2026-03". */
export function monthInWords(month: string): string {
  const [year, number] = month.split("-").map(Number);
  return `${MONTHS[number - 1]} ${year}`;
}

export const COMMITMENT_STATE_WORDS = { open: "Open", "in-progress": "In progress", overdue: "Overdue" } as const;
export type CommitmentState = keyof typeof COMMITMENT_STATE_WORDS;

export const ESCALATING_ROLE_WORDS: Record<string, string> = { "risk-owner": "Risk owner", "se-lead": "Strategy and Engagement lead" };
export const LEVEL_WORDS: Record<string, string> = { elt: "Executive leadership team", board: "Board" };

/** A stored word such as "site-visit" or "open" as a label: "Site visit", "Open". */
export function asWords(value: string): string {
  const spaced = value.replaceAll("-", " ").replaceAll("_", " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
