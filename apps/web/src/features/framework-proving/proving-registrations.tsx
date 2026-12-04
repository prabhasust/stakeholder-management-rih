// What the proving pages register in the shared registries, in simulated mode only (F-013 DEC-F013-02; FR-016,
// FR-021, FR-043): a quick-create entry, and for the issue record page the "Why can I see this?", timeline and assistant
// slots, so each place can be shown filled (issue) and unfilled (organisation). The words are proving content: the
// real ones come from F-020 (why), F-016 (timeline) and F-022 (assistant). Returns the way to take it all away again.
import { AiUnavailableState } from "../../shared/components/AiUnavailableState";
import { registerQuickCreate } from "../../shared/records/quick-create-registry";
import { registerRecordPageSlots } from "../../shared/records/record-page-slots";
import { navigate } from "../../shared/shell/routing";
import { provingListPath } from "./proving-routes";

export function registerProvingExtras(): () => void {
  const removeQuickCreate = registerQuickCreate({
    label: "New issue (proving)",
    kindClass: "business",
    // F-013 builds no create door (FR-028): the proving entry opens the proving issue list.
    run: () => navigate(provingListPath("issue")),
  });
  const removeSlots = registerRecordPageSlots("issue", {
    whyCanISeeThis: () => "Why can I see this? It is in a team scope you work in, at a level you are cleared for.",
    timeline: () => <p>Timeline: no entries are shown on the proving page.</p>,
    assistant: () => <AiUnavailableState />,
  });
  return () => {
    removeQuickCreate();
    removeSlots();
  };
}
