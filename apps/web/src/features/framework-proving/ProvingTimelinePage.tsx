// The simulated-only proving page of the timeline building block (F-016 T013, T015; Story 8; SC-008). It shows the block
// with two test-only kinds, so the block can be checked in a browser with a second kind and no change to the block:
// "commitment" (how a later feature's kind would look) and "sync-note" (an entry the hub made itself). The entries come
// from the page's own backend reply in tests/e2e/timeline-block.spec.ts; the person's timeline itself is T018's.
import { useEffect } from "react";
import { registerEntryKindDisplay } from "../../shared/timeline/entry-kind-display";
import { Timeline } from "../../shared/timeline/Timeline";
import { useRecordsSession } from "../../shared/records/records-context";

const PROVING_PERSON = { recordType: "person", recordId: "00000000-0000-4000-8000-0000000000a1" } as const;

export function ProvingTimelinePage() {
  const { client } = useRecordsSession();
  useEffect(() => {
    const removeCommitment = registerEntryKindDisplay("commitment", { icon: "☑", kindWord: "Commitment" });
    const removeSyncNote = registerEntryKindDisplay("sync-note", { icon: "✎", kindWord: "Sync note", systemEntryLook: { icon: "⌁" } });
    return () => {
      removeCommitment();
      removeSyncNote();
    };
  }, []);
  return <Timeline subject={PROVING_PERSON} getMyAccess={client.getMyAccess} />;
}
