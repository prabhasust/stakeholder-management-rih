// How a later feature adds a section to the admin area (F-034 FR-031; contracts/admin-area-ui.md section 1). The area shows
// its four own sections and, after them, every registered one. F-034 registers none, so "AI field modes" is not shown until
// F-019 or a later feature calls this. Same shape as `registerFeaturePage`: the call returns the call that takes it away.
import type { ReactNode } from "react";

export interface AdminSection {
  /** Lower-case with dashes; also the last part of the section's address (`/admin/<id>`). */
  id: string;
  /** The tab's name, for example "AI field modes". */
  label: string;
  render: () => ReactNode;
}

const sections = new Map<string, AdminSection>();

/** Adds a section after the four built-in ones. Returns the call that removes it again (used by tests). */
export function registerAdminSection(section: AdminSection): () => void {
  sections.set(section.id, section);
  return () => {
    if (sections.get(section.id) === section) sections.delete(section.id);
  };
}

/** The registered sections, in the order they were registered. */
export function registeredAdminSections(): readonly AdminSection[] {
  return [...sections.values()];
}
