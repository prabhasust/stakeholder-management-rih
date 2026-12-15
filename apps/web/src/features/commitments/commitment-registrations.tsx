// What the commitment screens put in the shell (F-021 FR-003, UI-02): the page of the commitments item, which owns the
// addresses under it (`/my-commitments/new`, `/my-commitments/<id>/edit`), "Commitment" in the header's quick create, "Add
// commitment" on an interaction's page and "New commitment" on a timeline. The shell offers each only to a user whose own
// rights let them create a commitment; the door that creates it decides again. Returns the call that takes them all away.
import { lazy, Suspense } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerQuickCreate } from "../../shared/records/quick-create-registry";
import { registerFeaturePage, type FeaturePageView } from "../../shared/shell/feature-pages";
import { navigate } from "../../shared/shell/routing";
import { registerEntryKindDisplay } from "../../shared/timeline/entry-kind-display";
import { registerFollowUpPlace, registerTimelineQuickAction } from "../../shared/timeline/timeline-place";
import { startCommitmentWith } from "./commitment-hand-over";
import { commitmentTimelineDisplay } from "./commitment-timeline-display";
import { commitmentPageOf, NEW_COMMITMENT_PATH } from "./commitment-paths";

// Loaded when someone opens one, so the first load of the app stays inside F-010's budget.
const CommitmentScreens = lazy(() => import("./CommitmentScreens"));

const TITLES = { list: "Commitments", new: "New commitment", removed: "Removed commitments", record: "Commitment", edit: "Edit commitment" } as const;

function commitmentPage(path: string): FeaturePageView {
  const address = commitmentPageOf(path);
  if (address === undefined) return null;
  return { title: TITLES[address.page], content: <Suspense fallback={<LoadingState />}><CommitmentScreens address={address} /></Suspense> };
}

// The shell registers once before its first route decision and again from an effect (Shell.tsx). The quick-create list
// keeps every entry, so the earlier one is taken away first and the menu never shows "Commitment" twice.
let removeQuickCreate: (() => void) | undefined;

export function registerCommitmentPages(): () => void {
  const removePage = registerFeaturePage("my-commitments", { ownsSubPaths: true, render: commitmentPage });
  removeQuickCreate?.();
  const removeCreate = registerQuickCreate({ label: "Commitment", kindClass: "business", run: () => navigate(NEW_COMMITMENT_PATH) });
  removeQuickCreate = removeCreate;
  // An interaction's page hands over the interaction and each person with the role they held (FR-003).
  const removeFollowUp = registerFollowUpPlace({
    place: "add-commitment",
    run: (handOver) => {
      startCommitmentWith({
        sourceInteractionId: handOver.interactionId, sourceName: "The interaction you came from",
        people: handOver.people.flatMap((person) => person.roles.map((role) => ({
          personId: person.personId, displayName: person.displayName, roleId: role.roleId, roleName: role.roleName,
        }))),
      });
      navigate(NEW_COMMITMENT_PATH);
    },
  });
  // A person's timeline starts a commitment with that person to link; they choose the role. An organisation links no one.
  const removeAction = registerTimelineQuickAction({
    key: "new-commitment", label: "New commitment", kindClass: "business",
    run: (subject) => {
      startCommitmentWith({ people: subject.recordType === "person" ? [{ personId: subject.recordId, displayName: "", roleId: "", roleName: "" }] : [] });
      navigate(NEW_COMMITMENT_PATH);
    },
  });
  // How a commitment entry looks on a person's or an organisation's timeline (F-016 TB-02).
  const removeDisplay = registerEntryKindDisplay("commitment", commitmentTimelineDisplay);
  return () => {
    removeDisplay();
    removePage();
    removeCreate();
    removeFollowUp();
    removeAction();
    if (removeQuickCreate === removeCreate) removeQuickCreate = undefined;
  };
}
