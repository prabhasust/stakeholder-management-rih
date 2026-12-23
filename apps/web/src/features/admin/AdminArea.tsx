// The admin area (F-034 S18, FR-029; contracts/admin-area-ui.md section 1): four sections as tabs, then any section a later
// feature registered. The address picks the section that opens (`/admin/usage`). The role check is the shell's: this page is
// only asked to render once the route decision has let a hub administrator in (FR-015).
import type { ReactNode } from "react";
import { Tabs, type TabSpec } from "../../shared/components/Tabs";
import { Page } from "../../shared/theme-components/Page";
import { registeredAdminSections } from "./admin-section-registry";
import { ADMIN_SECTIONS, adminSectionIdOf } from "./admin-paths";
import { useOptionalAdminClient } from "./api/admin-session";
import { SuccessMeasuresSection } from "./measures/SuccessMeasuresSection";
import { ReferenceListsSection } from "./reference-lists/ReferenceListsSection";
import { SettingsSection } from "./settings/SettingsSection";
import { UsageSection } from "./usage/UsageSection";

// The four built sections are chosen here; a section a person has no session for shows the placeholder.
function placeholderFor(label: string): ReactNode {
  return <p data-testid="admin-section-placeholder">{label} is not built yet.</p>;
}

/** The screen of a built section; a section not built yet, or one shown with no signed-in session, has the placeholder. */
function panelFor(sectionId: string, label: string, signedIn: boolean): ReactNode {
  if (sectionId === "reference-lists" && signedIn) return <ReferenceListsSection />;
  if (sectionId === "settings" && signedIn) return <SettingsSection />;
  if (sectionId === "usage" && signedIn) return <UsageSection />;
  if (sectionId === "success-measures" && signedIn) return <SuccessMeasuresSection />;
  return placeholderFor(label);
}

export function AdminArea({ path }: { path: string }) {
  const signedIn = useOptionalAdminClient() !== undefined;
  const tabs: TabSpec[] = [
    ...ADMIN_SECTIONS.map((section) => ({ id: section.id, label: section.label, panel: panelFor(section.id, section.label, signedIn) })),
    ...registeredAdminSections().map((section) => ({ id: section.id, label: section.label, panel: section.render() })),
  ];
  return (
    <div data-testid="admin-area">
      <Page description="The hub's lists, settings and figures, for administrators.">
        <Tabs label="Admin sections" tabs={tabs} registered={new Set()} initialTabId={adminSectionIdOf(path)} testIdPrefix="admin-tab-" />
      </Page>
    </div>
  );
}

export default AdminArea;
