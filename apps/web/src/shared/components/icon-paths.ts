// The hub's own outline icons (F-051 FR-034; design-system.md 3): each is one SVG path on a 24 by 24 grid, drawn as a
// stroke in the colour of the text around it. They are drawn for the hub, so there is no icon package or image file.
// A new icon is added here, never inside a feature.
import type { IconName } from "./icon-name";

export const ICON_PATHS: Record<IconName, string> = {
  // Navigation, in catalogue order.
  home: "M3 11.5 12 4l9 7.5M5.5 10v10h5v-6h3v6h5V10",
  inbox: "M4 13l2.5-8h11L20 13v6H4zM4 13h5a3 3 0 0 0 6 0h5",
  commitments: "M5 4h14v16H5zM8.5 12l2.5 2.5 4.5-5",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 5a3.2 3.2 0 0 1 0 6M17.5 14.5c2.2.7 3.5 2.8 3.5 5.5",
  organisations: "M4 21V4h10v17M14 9h6v12M3 21h18M7 8h4M7 12h4M7 16h4M17 13v4",
  map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  interactions: "M4 5h12v9H9l-4 3v-3H4zM16 9h4v8h-1v3l-4-3h-4",
  issues: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5v5.5M12 16.5v.01",
  positions: "M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5",
  risks: "M6 21V4M6 4h12l-3 4.5 3 4.5H6",
  accountability: "M12 3v18M7 21h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z",
  dashboards: "M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z",
  briefings: "M4 5c3-1.5 5.5-1 8 1 2.5-2 5-2.5 8-1v14c-3-1.5-5.5-1-8 1-2.5-2-5-2.5-8-1zM12 6v14",
  "data-quality": "M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6zM9 11.5l2.2 2.2 4-4",
  admin: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5",
  migration: "M4 6h10M4 12h6M4 18h10M16 8l4 4-4 4M10 12h10",
  knowledge: "M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM8 8h7M8 12h7",

  // Controls and card badges.
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.5 4.5",
  menu: "M4 7h16M4 12h16M4 17h16",
  chart: "M12 3a9 9 0 1 0 9 9h-9zM15 3.5A9 9 0 0 1 20.5 9H15z",
  refresh: "M20 5v5h-5M4 19v-5h5M19 10a7.5 7.5 0 0 0-13-3M5 14a7.5 7.5 0 0 0 13 3",
  question: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.8v.01",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6v.01M4.5 12v.01M4.5 18v.01",
  close: "M6 6l12 12M18 6 6 18",
  back: "M20 12H5M11 6l-6 6 6 6",

  // Marks the shared components put beside a word.
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  ai: "M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z",
  source: "M7 17 17 7M9 7h8v8",
  good: "M5 12.5l4.5 4.5L19 7.5",
  steady: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  cooling: "M5 8h14l-7 9z",
  risk: "M12 6l8 13H4z",
  overdue: "M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9v4l2.5 2M10 2h4",
  error: "M12 4 2.5 20h19zM12 10v4M12 17v.01",
  hub: "M4 11l8-7 8 7v9H4z",
  directory: "M6 4h13v16H6zM3.5 8h3M3.5 12h3M3.5 16h3M10 9h5M10 13h5",
  email: "M4 6h16v12H4zM4 7l8 6 8-6",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  imported: "M12 4v11M7 10.5l5 5 5-5M5 20h14",
  expand: "M6 9l6 6 6-6",
  collapse: "M9 6l6 6-6 6",
  follow: "M12 4l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z",
  // Kinds of interaction that no icon above already draws.
  phone: "M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z",
  workshop: "M4 4h16v11H4zM12 15v3M8 21l4-3 4 3M8 11l3-3 2 2 3-3",
};
