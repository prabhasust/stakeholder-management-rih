// The capture inbox (F-018 FR-013, FR-014, FR-025; UI contract section 1). From 1024 px the list is on the left and the
// review of the selected item on the right. Below that the list is the page, and an item opens as its own page
// (`/capture-inbox/<id>`) with a link back. "Add notes" sits in the page header.
import { useMemo, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { Skeleton } from "../../shared/components/Skeleton";
import { navigate } from "../../shared/shell/routing";
import { EmptyNote } from "../../shared/theme-components/EmptyNote";
import { Page } from "../../shared/theme-components/Page";
import { useMediaQuery } from "../../shared/theme-components/useMediaQuery";
import { ImportOneNoteDialog } from "../migration/ImportOneNoteDialog";
import { ListExport } from "../migration/ListExport";
import { createOneNoteClient } from "../migration/onenote-client";
import { AddNotesDialog } from "./AddNotesDialog";
import { createCaptureClient } from "./capture-client";
import { announceInboxChanged } from "./capture-events";
import { INBOX_WORDS, NOTES_WORDS } from "./capture-messages";
import { CAPTURE_INBOX_PATH } from "./capture-paths";
import { useCaptureSignIn } from "./capture-sign-in";
import { CaptureItemList } from "./CaptureItemList";
import { CaptureReview } from "./CaptureReview";
import { useInbox } from "./useInbox";
import "./capture.css";

/** From this many CSS pixels capture.css puts the list beside the review. */
const SIDE_BY_SIDE_FROM = 1024;
const SIDE_BY_SIDE = `(min-width: ${SIDE_BY_SIDE_FROM}px)`;

/** @param itemId the item the address names, if it names one */
export default function CaptureInboxPage({ itemId }: { itemId?: string }) {
  const signIn = useCaptureSignIn();
  // The shell shows this page only to a role that has the capture inbox.
  if (signIn === undefined) return null;
  // A change of address (list, or one item's own page) starts the screen afresh.
  return <Inbox key={itemId ?? "list"} signIn={signIn} itemId={itemId} />;
}

function Inbox({ signIn, itemId }: { signIn: NonNullable<ReturnType<typeof useCaptureSignIn>>; itemId?: string }) {
  const client = useMemo(() => createCaptureClient(signIn), [signIn]);
  const inbox = useInbox(client);
  const sideBySide = useMediaQuery(SIDE_BY_SIDE);
  const [chosen, setChosen] = useState<string | undefined>(itemId);
  const [addingNotes, setAddingNotes] = useState(false);
  const [importingOneNote, setImportingOneNote] = useState(false);
  const oneNoteClient = useMemo(() => createOneNoteClient(signIn), [signIn]);
  // Discarded here and perhaps still in the list that was read before the discard.
  const [discarded, setDiscarded] = useState<readonly string[]>([]);
  const items = inbox.items.filter((item) => !discarded.includes(item.id));
  // Beside the list the first item is shown until another is chosen. It is then held, so that confirming it does not
  // swap the screen to the next item before the user has read "Saved".
  const firstId = items[0]?.id;
  if (sideBySide && chosen === undefined && firstId !== undefined) setChosen(firstId);

  const open = (id: string) => (sideBySide ? setChosen(id) : navigate(`${CAPTURE_INBOX_PATH}/${id}`));

  /** After a discard the item is gone, so the next one is shown. */
  function afterDiscard() {
    if (itemId !== undefined) return navigate(CAPTURE_INBOX_PATH);
    if (chosen !== undefined) setDiscarded([...discarded, chosen]);
    setChosen(undefined);
  }

  /** The new note is read into the list and the header count, and opened for review. */
  function afterAdding(id: string) {
    setAddingNotes(false);
    announceInboxChanged();
    open(id);
  }

  /** The imported pages are in the list and the header count once the inbox is read again. */
  function afterImporting() {
    announceInboxChanged();
    inbox.reload();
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
  const isEmpty = items.length === 0 && chosen === undefined;
  return (
    <Page actions={(
      <>
        <SecondaryButton label={NOTES_WORDS.title} onClick={() => setAddingNotes(true)} />
        <SecondaryButton label={INBOX_WORDS.importOneNote} onClick={() => setImportingOneNote(true)} />
        {/* F-033 CR-F033-04 B: the user's own inbox, when the backend lists `capture-inbox` for them. */}
        <ListExport listId="capture-inbox" />
      </>
    )}>
      {isEmpty ? (
        <EmptyNote icon="inbox" text={inbox.matchingSwitchedOn ? INBOX_WORDS.emptyWithMatching : INBOX_WORDS.emptyWithoutMatching} />
      ) : (
        <div className="capture-columns">
          {/* The waiting items in one panel with a header band, as Home's blocks are (owner, 15 Dec 2026). */}
          <section className="theme-card capture-list" aria-labelledby="capture-list-title">
            <div className="capture-band">
              <span className="capture-band-tile" aria-hidden="true"><Icon name="inbox" /></span>
              <div className="capture-band-heading">
                <p className="capture-band-area">{INBOX_WORDS.listArea}</p>
                <h2 id="capture-list-title" className="capture-band-title">{INBOX_WORDS.listName}</h2>
              </div>
              <p className="capture-band-meta">{INBOX_WORDS.countWords(items.length, inbox.hasMore)}</p>
            </div>
            {items.length > 0 && <CaptureItemList items={items} selectedId={chosen} onOpen={open} />}
            {inbox.hasMore && <p className="capture-list-more"><SecondaryButton label={INBOX_WORDS.more} onClick={inbox.showMore} /></p>}
          </section>
          {sideBySide && review}
        </div>
      )}
      {addingNotes && <AddNotesDialog client={client} onAdded={afterAdding} onClose={() => setAddingNotes(false)} />}
      {importingOneNote && <ImportOneNoteDialog client={oneNoteClient} onClose={() => setImportingOneNote(false)} onImported={afterImporting} />}
    </Page>
  );
}
