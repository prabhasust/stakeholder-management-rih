// What the register registers in the shell (F-014 CR-F014-03): the page of the Stakeholders item, which owns the
// record addresses under it (`/stakeholders/people/<id>`, `/stakeholders/organisations/<id>`), and the page of the
// Organisations item. Role hiding stays the shell's: a page is asked to render only once the user's roles allow it.
// Returns the call that takes both away again.
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { OrganisationRecordPage } from "./OrganisationRecordPage";
import { PersonRecordPage } from "./PersonRecordPage";
import { registerPageOf } from "./register-paths";
import { StakeholderListPage } from "./StakeholderListPage";

/** The page an address under the register shows, or null when the register has none there (the shell's not found). */
function registerPage(path: string): FeaturePageView {
  const page = registerPageOf(path);
  if (page === undefined) return null;
  if (page.page === "person") return { title: "Person", content: <PersonRecordPage key={page.id} id={page.id} /> };
  if (page.page === "organisation") return { title: "Organisation", content: <OrganisationRecordPage key={page.id} id={page.id} /> };
  return page.kind === "organisation"
    ? { title: "Organisations", content: <StakeholderListPage key="organisations" kind="organisation" /> }
    : { title: "Stakeholders", content: <StakeholderListPage key="stakeholders" /> };
}

export function registerRegisterPages(): () => void {
  const removeStakeholders = registerFeaturePage("stakeholders", { ownsSubPaths: true, render: registerPage });
  const removeOrganisations = registerFeaturePage("organisations", { ownsSubPaths: false, render: registerPage });
  return () => {
    removeStakeholders();
    removeOrganisations();
  };
}
