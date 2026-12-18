// The names of the icons the shared components use. Kept apart from Icon.tsx so a plain .ts module can name an icon without
// loading the component (and the type check of that module needs no JSX setting).

/** The icons the shared components use. Their drawings are in icon-paths.ts. */
export type IconName =
  | "home" | "inbox" | "commitments" | "people" | "organisations" | "map" | "interactions" | "issues" | "positions"
  | "risks" | "accountability" | "dashboards" | "briefings" | "data-quality" | "admin" | "migration" | "knowledge"
  | "search" | "menu" | "chart" | "refresh" | "question" | "grid" | "list" | "close" | "back"
  | "lock" | "ai" | "source" | "good" | "steady" | "cooling" | "risk" | "overdue" | "error"
  | "hub" | "directory" | "email" | "calendar" | "imported" | "expand" | "collapse" | "follow" | "phone" | "workshop";
