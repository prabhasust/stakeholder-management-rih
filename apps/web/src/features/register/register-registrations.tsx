// What the register registers in the shell (F-014 CR-F014-03): the page of the Stakeholders item, which owns the
// record addresses under it (`/stakeholders/people/<id>`, `/stakeholders/organisations/<id>`, and the two create
// forms), and the page of the Organisations item. Role hiding stays the shell's: a page is asked to render only once
// the user's roles allow it. The header's quick create (+) gets "Person" and "Organisation" (F-013 FR-021, UI-04): it
// lists them only when the user's actions allow `create` on business records, and the create door decides again.
// Returns the call that takes all of it away again.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerQuickCreate } from "../../shared/records/quick-create-registry";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { navigate } from "../../shared/shell/routing";
import { NEW_ORGANISATION_PATH, NEW_PERSON_PATH, registerPageOf } from "./register-paths";

// Every register page (the list with its detail panel, the record pages and the two create forms) is loaded when someone
// opens one, so the first load of the app stays inside F-010's budget (`tests/performance/bundle-size.test.ts`).
const StakeholderListPage = lazy(() => import("./StakeholderListPage").then((module) => ({ default: module.StakeholderListPage })));
const PersonRecordPage = lazy(() => import("./PersonRecordPage").then((module) => ({ default: module.PersonRecordPage })));
const OrganisationRecordPage = lazy(() => import("./OrganisationRecordPage").then((module) => ({ default: module.OrganisationRecordPage })));
const PersonForm = lazy(() => import("./PersonForm").then((module) => ({ default: module.PersonForm })));
const OrganisationForm = lazy(() => import("./OrganisationForm").then((module) => ({ default: module.OrganisationForm })));

/** The page an address under the register shows, or null when the register has none there (the shell's not found). */
function registerPage(path: string): FeaturePageView {
  const page = registerPageOf(path);
  if (page === undefined) return null;
  if (page.page === "person") return { title: "Person", content: <Suspense fallback={<LoadingState />}><PersonRecordPage key={page.id} id={page.id} /></Suspense> };
  if (page.page === "organisation") return { title: "Organisation", content: <Suspense fallback={<LoadingState />}><OrganisationRecordPage key={page.id} id={page.id} /></Suspense> };
  if (page.page === "new-person") return { title: "New person", content: <Suspense fallback={<LoadingState />}><PersonForm key="new-person" /></Suspense> };
  if (page.page === "new-organisation") return { title: "New organisation", content: <Suspense fallback={<LoadingState />}><OrganisationForm key="new-organisation" /></Suspense> };
  return page.kind === "organisation"
    ? { title: "Organisations", content: <Suspense fallback={<LoadingState />}><StakeholderListPage key="organisations" kind="organisation" /></Suspense> }
    : { title: "Stakeholders", content: <Suspense fallback={<LoadingState />}><StakeholderListPage key="stakeholders" /></Suspense> };
}

// The shell registers once before its first route decision and again from an effect (Shell.tsx). A page registration
// replaces the earlier one by its item key; the quick-create list keeps every entry, so the earlier pair is taken away
// here first, and the menu never shows "Person" twice.
let removeQuickCreates: (() => void) | undefined;

function registerQuickCreates(): () => void {
  removeQuickCreates?.();
  const removePerson = registerQuickCreate({ label: "Person", kindClass: "business", run: () => navigate(NEW_PERSON_PATH) });
  const removeOrganisation = registerQuickCreate({ label: "Organisation", kindClass: "business", run: () => navigate(NEW_ORGANISATION_PATH) });
  const removeBoth = () => {
    removePerson();
    removeOrganisation();
    if (removeQuickCreates === removeBoth) removeQuickCreates = undefined;
  };
  removeQuickCreates = removeBoth;
  return removeBoth;
}

export function registerRegisterPages(): () => void {
  const removeStakeholders = registerFeaturePage("stakeholders", { ownsSubPaths: true, render: registerPage });
  const removeOrganisations = registerFeaturePage("organisations", { ownsSubPaths: false, render: registerPage });
  const removeCreates = registerQuickCreates();
  return () => {
    removeStakeholders();
    removeOrganisations();
    removeCreates();
  };
}
