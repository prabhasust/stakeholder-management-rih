// The words of the weekly digest page and the profile card (F-031 UI-08, UI-09). The headings and the empty-section sentences are the
// spec's (Story 8 scenario 4), word for word; every other wording is a proposal (DEC-F031-12). A date is shown as "15 Dec 2026" on the
// Canberra clock. Nothing here says "updated", names a field or holds a value.
import { DIGEST_TITLE } from "./digest-title";

export const DIGEST_WORDS = {
  title: DIGEST_TITLE,
  whatChanged: "What changed",
  whatIsOverdue: "What is overdue",
  whatIsNext: "What is next",
  newInteractionsByRole: "New interactions by role",
  nothingChanged: "Nothing changed on your stakeholders.",
  nothingOverdue: "Nothing is overdue.",
  nothingNext: "Nothing is due in the next 7 days.",
  noNewInteractions: "No new interactions.",
  nothingNew: "Nothing new this week",
  retiredRole: "(no longer used)",
} as const;

export const CHOICE_WORDS = {
  cardTitle: "Weekly digest",
  channelLabel: "How we tell you",
  dayLabel: "Which day",
  save: "Save",
  link: "Your weekly digest",
  loadFailed: "Your weekly digest settings could not be loaded. Try again.",
} as const;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const CANBERRA_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" });

/** "2026-12-15" as "15 Dec 2026". */
export function dateWords(date: string): string {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** A stored date-time as the Canberra day it falls on, in words. */
export function canberraDateWords(dateTime: string): string {
  return dateWords(CANBERRA_DAY.format(new Date(dateTime)));
}

export const WEEKDAY_WORDS = {
  monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday", thursday: "Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday",
} as const;
export const CHANNEL_WORDS = { teams: "Teams", email: "Email" } as const;
