// The admin area (F-034 S18, FR-029; contracts/admin-area-ui.md section 1): four sections as tabs, then any section a later
// feature registered. The address picks the section that opens (`/admin/usage`). The role check is the shell's: this page is
// only asked to render once the route decision has let a hub administrator in (FR-015).
import type { ReactNode } from "react";
import { Tabs, type TabSpec } from "../../shared/components/Tabs";
import { Page } from "../../shared/theme-components/Page";
import { registeredAdminSections } from "./admin-section-registry";
import { ADMIN_SECTIONS, adminSectionIdOf } from "./admin-paths";

// Later tasks put each section's screen here (T019 reference lists, T025 settings, T030 usage, T033 success measures).
function placeholderFor(label: string): ReactNode {
  return <p data-testid="admin-section-placeholder">{label} is not built yet.</p>;
}

export function AdminArea({ path }: { path: string }) {
  const tabs: TabSpec[] = [
    ...ADMIN_SECTIONS.map((section) => ({ id: section.id, label: section.label, panel: placeholderFor(section.label) })),
    ...registeredAdminSections().map((section) => ({ id: section.id, label: section.label, panel: section.render() })),
  ];
  return (
    <div data-testid="admin-area">
      <Page>
        <Tabs label="Admin sections" tabs={tabs} registered={new Set()} initialTabId={adminSectionIdOf(path)} testIdPrefix="admin-tab-" />
      </Page>
    </div>
  );
}

export default AdminArea;
