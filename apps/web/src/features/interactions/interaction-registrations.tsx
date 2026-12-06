// What the interaction feature registers in the shell (F-016 CR-F016-04; FR-025, FR-026): the page of the Interactions
// item, which owns the addresses under it (the record, its edit form, the new form and the removed list), the header's
// quick create entry "Log an interaction", how an interaction looks on a timeline, and the timeline on a person's page.
// Role hiding stays the shell's: a page is asked to render only once the user's roles allow the item, and the create
// door decides again on the server.
// Returns the call that takes all of it away again.
//
// T009 registered the item with a plain holding page; T018 added the timeline; T023 puts the record page and the form
// here. The list and the removed list keep the holding page until their tasks.
import { registerQuickCreate } from "../../shared/records/quick-create-registry";
import { registerRecordPageSlots } from "../../shared/records/record-page-slots";
import { useRecordsSession } from "../../shared/records/records-context";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { navigate } from "../../shared/shell/routing";
import { registerEntryKindDisplay } from "../../shared/timeline/entry-kind-display";
import { Timeline } from "../../shared/timeline/Timeline";
import type { TimelineSubject } from "../../shared/timeline/timeline-client";
import { registerTimelineQuickAction } from "../../shared/timeline/timeline-place";
import { InteractionForm } from "./InteractionForm";
import { InteractionRecordPage } from "./InteractionRecordPage";
import { InteractionsHomePage } from "./InteractionsHomePage";
import { REMOVAL_WORDS } from "./interaction-messages";
import { RemovedInteractionsPage } from "./RemovedInteractionsPage";

const NEW_INTERACTION_PATH = "/interactions/new";
/** The five addresses of the item: the list, one interaction, its edit form, the new form and the removed list. */
const INTERACTION_ADDRESS = /^\/interactions(\/(new|removed|[^/]+(\/edit)?))?$/;
const EDIT_ADDRESS = /^\/interactions\/([^/]+)\/edit$/;
const RECORD_ADDRESS = /^\/interactions\/([^/]+)$/;
/** A plain symbol, hidden from screen readers by the block: the type word says the same. */
const INTERACTION_ICON = "◉";

const REMOVED_ADDRESS = "/interactions/removed";

/** The restore list of the kind in the address's `removal`, or null (not found) when the address names none (UI-05). */
function removedListPage(): FeaturePageView {
  const removal = new URLSearchParams(window.location.search).get("removal");
  if (removal !== "soft-deleted" && removal !== "archived") return null;
  return { title: REMOVAL_WORDS.listTitleOf[removal], content: <RemovedInteractionsPage key={removal} removal={removal} /> };
}

/** The page an address under Interactions shows, or null (the shell's not found) for any other address. */
function interactionPage(path: string): FeaturePageView {
  if (!INTERACTION_ADDRESS.test(path)) return null;
  if (path === NEW_INTERACTION_PATH) return { title: "Log an interaction", content: <InteractionForm /> };
  const edit = EDIT_ADDRESS.exec(path);
  if (edit !== null) return { title: "Edit interaction", content: <InteractionForm key={edit[1]} editId={edit[1]} /> };
  const one = RECORD_ADDRESS.exec(path);
  // "removed" is the restore list of one kind, not an interaction's id (UI-05).
  if (path === REMOVED_ADDRESS) return removedListPage();
  if (one !== null && one[1] !== "removed") return { title: "Interaction", content: <InteractionRecordPage key={one[1]} id={one[1]} /> };
  return { title: "Interactions", content: <InteractionsHomePage /> };
}

/** The new form's address for a timeline: a person's timeline starts the form with that person on it. */
function newInteractionPathFor(subject: TimelineSubject): string {
  return subject.recordType === "person" ? `${NEW_INTERACTION_PATH}?person=${encodeURIComponent(subject.recordId)}` : NEW_INTERACTION_PATH;
}

/** A person's timeline: the shared block, given the person and what the user's access allows ("Log one"). */
function PersonTimeline({ personId }: { personId: string }) {
  const { client } = useRecordsSession();
  return <Timeline subject={{ recordType: "person", recordId: personId }} getMyAccess={client.getMyAccess} />;
}

// The shell registers once before its first route decision and again from an effect (Shell.tsx). The quick-create
// list keeps every entry, so the earlier registrations are taken away first and nothing is shown twice.
let removeEarlier: (() => void) | undefined;

export function registerInteractionPages(): () => void {
  removeEarlier?.();
  const removePage = registerFeaturePage("interactions", { ownsSubPaths: true, render: interactionPage });
  const removeCreate = registerQuickCreate({ label: "Log an interaction", kindClass: "business", run: () => navigate(NEW_INTERACTION_PATH) });
  const removeLogOne = registerTimelineQuickAction({
    key: "log-an-interaction", label: "Log an interaction", kindClass: "business", run: (subject) => navigate(newInteractionPathFor(subject)),
  });
  // An interaction's own type word and its source say what it is, so the kind word is the fallback only.
  const removeDisplay = registerEntryKindDisplay("interaction", { icon: INTERACTION_ICON, kindWord: "Interaction" });
  // An organisation's timeline is added with the organisation roll-up (T028).
  const removeSlots = registerRecordPageSlots("person", { timeline: (record) => <PersonTimeline key={record.id} personId={record.id} /> });
  const removeAll = () => {
    removePage();
    removeCreate();
    removeLogOne();
    removeDisplay();
    removeSlots();
    if (removeEarlier === removeAll) removeEarlier = undefined;
  };
  removeEarlier = removeAll;
  return removeAll;
}
