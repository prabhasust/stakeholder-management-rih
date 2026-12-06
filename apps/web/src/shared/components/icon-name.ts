// The names of the icons the shared components use. Kept apart from Icon.tsx so a plain .ts module can name an icon without
// loading the component (and the type check of that module needs no JSX setting).

/** The icons the shared components use. */
export type IconName =
  | "lock" | "ai" | "source" | "good" | "steady" | "cooling" | "risk" | "overdue" | "error"
  | "hub" | "directory" | "email" | "calendar" | "imported" | "expand" | "collapse" | "follow";
