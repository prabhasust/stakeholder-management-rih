// What the interaction feature registers in the shell (F-016 CR-F016-04; FR-025, FR-026): the page of the Interactions
// item, which owns the addresses under it (the record, its edit form, the new form and the removed list), and the
// header's quick create entry "Log an interaction". Role hiding stays the shell's: a page is asked to render only once
// the user's roles allow the item, and the create door decides again on the server.
// Returns the call that takes all of it away again.
//
// T009 registers the item with a plain holding page. T018 and T023 put the timeline, the record page and the form here.
import { registerQuickCreate } from "../../shared/records/quick-create-registry";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { navigate } from "../../shared/shell/routing";

const NEW_INTERACTION_PATH = "/interactions/new";
/** The five addresses of the item: the list, one interaction, its edit form, the new form and the removed list. */
const INTERACTION_ADDRESS = /^\/interactions(\/(new|removed|[^/]+(\/edit)?))?$/;

/** The page an address under Interactions shows, or null (the shell's not found) for any other address. */
function interactionPage(path: string): FeaturePageView {
  if (!INTERACTION_ADDRESS.test(path)) return null;
  return { title: "Interactions", content: <p data-testid="interactions-page">Interactions</p> };
}

// The shell registers once before its first route decision and again from an effect (Shell.tsx). The quick-create
// list keeps every entry, so the earlier one is taken away first and the menu never shows the entry twice.
let removeQuickCreate: (() => void) | undefined;

export function registerInteractionPages(): () => void {
  removeQuickCreate?.();
  const removePage = registerFeaturePage("interactions", { ownsSubPaths: true, render: interactionPage });
  const removeCreate = registerQuickCreate({ label: "Log an interaction", kindClass: "business", run: () => navigate(NEW_INTERACTION_PATH) });
  const removeAll = () => {
    removePage();
    removeCreate();
    if (removeQuickCreate === removeAll) removeQuickCreate = undefined;
  };
  removeQuickCreate = removeAll;
  return removeAll;
}
