// What the interaction feature registers in the shell (F-016 CR-F016-04; FR-025, FR-026): the page of the Interactions
// item, which owns the addresses under it (the record, its edit form, the new form and the removed list), the header's
// quick create entry "Log an interaction", how an interaction looks on a timeline, and the timeline on a person's page.
// Role hiding stays the shell's: a page is asked to render only once the user's roles allow the item, and the create
// door decides again on the server.
// Returns the call that takes all of it away again.
import { lazy, Suspense, type ReactNode } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerQuickCreate } from "../../shared/records/quick-create-registry";
import { registerRecordPageSlots } from "../../shared/records/record-page-slots";
import { useRecordsSession } from "../../shared/records/records-context";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { navigate } from "../../shared/shell/routing";
import { registerEntryKindDisplay } from "../../shared/timeline/entry-kind-display";
import type { TimelineEntryView, TimelineSubject } from "../../shared/timeline/timeline-client";
import { LOG_INTERACTION_ACTION_KEY, registerTimelineQuickAction } from "../../shared/timeline/timeline-place";
import { INTERACTION_ICON, interactionTypeIcon } from "./interaction-icon";
import { REMOVAL_LIST_TITLES } from "./removal-titles";

// The four pages load when first opened, not with the shell, so the first-load JavaScript stays inside F-010's budget
// (the same way F-014 loads its forms).
const InteractionForm = lazy(() => import("./InteractionForm").then((module) => ({ default: module.InteractionForm })));
const InteractionRecordPage = lazy(() => import("./InteractionRecordPage").then((module) => ({ default: module.InteractionRecordPage })));
const InteractionsHomePage = lazy(() => import("./InteractionsHomePage").then((module) => ({ default: module.InteractionsHomePage })));
const RemovedInteractionsPage = lazy(() => import("./RemovedInteractionsPage").then((module) => ({ default: module.RemovedInteractionsPage })));

const Timeline = lazy(() => import("../../shared/timeline/Timeline").then((module) => ({ default: module.Timeline })));
const SourcePanel = lazy(() => import("./SourcePanel").then((module) => ({ default: module.SourcePanel })));

/** "Open source" in a timeline entry's footer, for an interaction made from an email, event or document (FR-023). */
function openSourceOf(entry: TimelineEntryView): ReactNode {
  if (entry.source === null) return null;
  const sourceType = entry.source.sourceType as "email" | "calendar-event" | "document";
  return <Suspense fallback={null}><SourcePanel interactionId={entry.id} sourceType={sourceType} buttonLabel="Open source" /></Suspense>;
}

/** A lazily loaded page, with the shared loading words while it arrives. */
const loading = (page: ReactNode) => <Suspense fallback={<LoadingState />}>{page}</Suspense>;

const NEW_INTERACTION_PATH = "/interactions/new";
/** The five addresses of the item: the list, one interaction, its edit form, the new form and the removed list. */
const INTERACTION_ADDRESS = /^\/interactions(\/(new|removed|[^/]+(\/edit)?))?$/;
const EDIT_ADDRESS = /^\/interactions\/([^/]+)\/edit$/;
const RECORD_ADDRESS = /^\/interactions\/([^/]+)$/;
const REMOVED_ADDRESS = "/interactions/removed";

/**
 * The restore list of the kind in the address's `removal`. An address that names no kind shows the Interactions page,
 * which links to the lists the user may open (UI-05): the address is still the feature's, never "not found".
 */
function removedListPage(): FeaturePageView {
  const removal = new URLSearchParams(window.location.search).get("removal");
  if (removal !== "soft-deleted" && removal !== "archived") return { title: "Interactions", content: loading(<InteractionsHomePage />) };
  return { title: REMOVAL_LIST_TITLES[removal], content: loading(<RemovedInteractionsPage key={removal} removal={removal} />) };
}

/** The page an address under Interactions shows, or null (the shell's not found) for any other address. */
function interactionPage(path: string): FeaturePageView {
  if (!INTERACTION_ADDRESS.test(path)) return null;
  if (path === NEW_INTERACTION_PATH) return { title: "Log an interaction", content: loading(<InteractionForm />) };
  const edit = EDIT_ADDRESS.exec(path);
  if (edit !== null) return { title: "Edit interaction", content: loading(<InteractionForm key={edit[1]} editId={edit[1]} />) };
  const one = RECORD_ADDRESS.exec(path);
  // "removed" is the restore list of one kind, not an interaction's id (UI-05).
  if (path === REMOVED_ADDRESS) return removedListPage();
  if (one !== null && one[1] !== "removed") return { title: "Interaction", content: loading(<InteractionRecordPage key={one[1]} id={one[1]} />) };
  return { title: "Interactions", content: loading(<InteractionsHomePage />) };
}

/** The new form's address for a timeline: a person's timeline starts the form with that person on it. */
function newInteractionPathFor(subject: TimelineSubject): string {
  return subject.recordType === "person" ? `${NEW_INTERACTION_PATH}?person=${encodeURIComponent(subject.recordId)}` : NEW_INTERACTION_PATH;
}

/** A record page's timeline: the shared block, given the record, its card title and what the user's access allows. */
function RecordTimeline({ subject }: { subject: TimelineSubject }) {
  const { client } = useRecordsSession();
  return loading(<Timeline subject={subject} getMyAccess={client.getMyAccess} heading="Interaction history" />);
}

/** Fills the timeline column of one register record page; the key makes another record start a fresh timeline. */
function registerTimelineColumn(recordType: TimelineSubject["recordType"]): () => void {
  return registerRecordPageSlots(recordType, {
    timeline: (record) => <RecordTimeline key={record.id} subject={{ recordType, recordId: record.id }} />,
  });
}

// The shell registers once before its first route decision and again from an effect (Shell.tsx). The quick-create
// list keeps every entry, so the earlier registrations are taken away first and nothing is shown twice.
let removeEarlier: (() => void) | undefined;

export function registerInteractionPages(): () => void {
  removeEarlier?.();
  const removePage = registerFeaturePage("interactions", { ownsSubPaths: true, render: interactionPage });
  const removeCreate = registerQuickCreate({ label: "Log an interaction", kindClass: "business", run: () => navigate(NEW_INTERACTION_PATH) });
  const removeLogOne = registerTimelineQuickAction({
    key: LOG_INTERACTION_ACTION_KEY, label: "Log an interaction", kindClass: "business", run: (subject) => navigate(newInteractionPathFor(subject)),
  });
  // An interaction's own type word and its source say what it is, so the kind word is the fallback only.
  const removeDisplay = registerEntryKindDisplay("interaction", { icon: INTERACTION_ICON, iconOfType: interactionTypeIcon, kindWord: "Interaction", footer: openSourceOf });
  const removePersonColumn = registerTimelineColumn("person");
  const removeOrganisationColumn = registerTimelineColumn("organisation");
  const removeAll = () => {
    removePage();
    removeCreate();
    removeLogOne();
    removeDisplay();
    removePersonColumn();
    removeOrganisationColumn();
    if (removeEarlier === removeAll) removeEarlier = undefined;
  };
  removeEarlier = removeAll;
  return removeAll;
}
