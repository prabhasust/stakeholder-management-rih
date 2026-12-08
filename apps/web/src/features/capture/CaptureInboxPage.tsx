// The capture inbox (F-018 FR-013, FR-014; UI contract section 1). From 1024 px the list is on the left and the review
// of the selected item on the right. Below that the list is the page, and an item opens as its own page
// (`/capture-inbox/<id>`) with a link back.
import { useMemo, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { Skeleton } from "../../shared/components/Skeleton";
import { navigate } from "../../shared/shell/routing";
import { EmptyNote } from "../../shared/theme-components/EmptyNote";
import { Page } from "../../shared/theme-components/Page";
import { useMediaQuery } from "../../shared/theme-components/useMediaQuery";
import { createCaptureClient } from "./capture-client";
import { INBOX_WORDS } from "./capture-messages";
import { CAPTURE_INBOX_PATH } from "./capture-paths";
import { useCaptureSignIn } from "./capture-sign-in";
import { CaptureItemList } from "./CaptureItemList";
import { CaptureReview } from "./CaptureReview";
import { useInbox } from "./useInbox";
import "./capture.css";

const SIDE_BY_SIDE = "(min-width: 1024px)";

/** @param itemId the item the address names, if it names one */
export default function CaptureInboxPage({ itemId }: { itemId?: string }) {
  const signIn = useCaptureSignIn();
  // The shell shows this page only to a role that has the capture inbox.
  if (signIn === undefined) return null;
  return <Inbox signIn={signIn} itemId={itemId} />;
}

function Inbox({ signIn, itemId }: { signIn: NonNullable<ReturnType<typeof useCaptureSignIn>>; itemId?: string }) {
  const client = useMemo(() => createCaptureClient(signIn), [signIn]);
  const inbox = useInbox(client);
  const sideBySide = useMediaQuery(SIDE_BY_SIDE);
  const [chosen, setChosen] = useState<string | undefined>(itemId);
  // Beside the list the first item is shown until another is chosen. It is then held, so that confirming it does not
  // swap the screen to the next item before the user has read "Saved".
  const firstId = inbox.items[0]?.id;
  if (sideBySide && chosen === undefined && firstId !== undefined) setChosen(firstId);

  const open = (id: string) => (sideBySide ? setChosen(id) : navigate(`${CAPTURE_INBOX_PATH}/${id}`));

  /** After a discard the item is gone, so the next one is shown. */
  function afterDiscard() {
    if (itemId !== undefined) return navigate(CAPTURE_INBOX_PATH);
    setChosen(undefined);
  }

  const review = chosen === undefined ? null : (
    <CaptureReview key={chosen} client={client} itemId={chosen} matchingSwitchedOn={inbox.matchingSwitchedOn} onDiscarded={afterDiscard} />
  );

  if (!sideBySide && chosen !== undefined) {
    return (
      <Page>
        <InAppLink path={CAPTURE_INBOX_PATH}>{INBOX_WORDS.back}</InAppLink>
        {review}
      </Page>
    );
  }
  if (inbox.status === "loading") return <Page description={INBOX_WORDS.loading}><Skeleton shape="list" rows={4} /></Page>;
  if (inbox.status === "failed") return <Page><ErrorState message={INBOX_WORDS.loadFailed} onTryAgain={inbox.reload} /></Page>;
  if (inbox.items.length === 0 && chosen === undefined) {
    return (
      <Page>
        <EmptyNote icon="inbox" text={inbox.matchingSwitchedOn ? INBOX_WORDS.emptyWithMatching : INBOX_WORDS.emptyWithoutMatching} />
      </Page>
    );
  }
  return (
    <Page>
      <div className="capture-columns">
        <div className="capture-list">
          {inbox.items.length > 0 && <CaptureItemList items={inbox.items} selectedId={chosen} onOpen={open} />}
          {inbox.hasMore && <SecondaryButton label={INBOX_WORDS.more} onClick={inbox.showMore} />}
        </div>
        {sideBySide && review}
      </div>
    </Page>
  );
}
