// The addresses of the admin area (F-034 contracts/admin-area-ui.md section 1). Plain code with no screen in it, so the shell can
// decide whether an address has a page without loading the area's code.
import { registeredAdminSections } from "./admin-section-registry";

/** The four sections in the order the page shows them. `id` is the last part of the address and of the test id. */
export const ADMIN_SECTIONS = [
  { id: "reference-lists", label: "Reference lists" },
  { id: "settings", label: "Settings" },
  { id: "usage", label: "Usage" },
  { id: "success-measures", label: "Success measures" },
] as const;

/** The section an address names: `/admin/usage` is "usage"; `/admin` and anything else gives undefined (the first opens). */
export function adminSectionIdOf(path: string): string | undefined {
  return /^\/admin\/([a-z0-9-]+)\/?$/.exec(path)?.[1];
}

/** True for `/admin`, a built-in section's address, and a registered section's address. */
export function isAdminAddress(path: string): boolean {
  if (/^\/admin\/?$/.test(path)) return true;
  const id = adminSectionIdOf(path);
  return id !== undefined && (ADMIN_SECTIONS.some((section) => section.id === id) || registeredAdminSections().some((section) => section.id === id));
}
