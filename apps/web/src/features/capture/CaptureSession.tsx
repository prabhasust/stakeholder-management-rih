// The part of capture that is there on every page for a capture user (F-018 FR-009, FR-013): it runs the session tick,
// puts the inbox count in the header, and fills the timeline's "Save an email" place. It is its own chunk, so the first
// load of the app carries none of it.
import { useEffect, useId, useMemo, useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton, SECONDARY_BUTTON_CLASS } from "../../shared/components/SecondaryButton";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { registerHeaderControl } from "../../shared/shell/header-controls";
import { navigate } from "../../shared/shell/routing";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import { registerTimelineQuickAction } from "../../shared/timeline/timeline-place";
import { createCaptureClient, type CaptureClient } from "./capture-client";
import { announceInboxChanged, askHowToSaveAnEmail, onAskHowToSaveAnEmail, onInboxChanged } from "./capture-events";
import { INBOX_WORDS } from "./capture-messages";
import { CAPTURE_INBOX_PATH } from "./capture-paths";
import { startSessionTick } from "./capture-session-tick";

/** "Capture inbox 5" in the header. Nothing at all is registered at 0, or while the count cannot be read. */
function useHeaderCount(client: CaptureClient): void {
  const [count, setCount] = useState<string>();

  useEffect(() => {
    const read = () => client.getCount().then(
      ({ newCount, more }) => setCount(newCount === 0 ? undefined : `${newCount}${more ? "+" : ""}`),
      () => setCount(undefined),
    );
    void read();
    return onInboxChanged(() => void read());
  }, [client]);

  useEffect(() => {
    if (count === undefined) return;
    return registerHeaderControl({
      place: "capture-inbox",
      render: () => (
        <InAppLink path={CAPTURE_INBOX_PATH} className={`${SECONDARY_BUTTON_CLASS} header-count`}>
          {INBOX_WORDS.headerLink} <span className="kind-chip">{count}</span>
        </InAppLink>
      ),
    });
  }, [count]);
}

/** What the timeline's "Save an email" place opens. There is no Outlook add-in yet, so it says so (DEC-F018-13). */
function SaveAnEmailHelp() {
  const [open, setOpen] = useState(false);
  const headingId = useId();
  useEffect(() => onAskHowToSaveAnEmail(() => setOpen(true)), []);
  useEffect(() => registerTimelineQuickAction({
    key: "save-an-email", label: INBOX_WORDS.saveAnEmail, kindClass: "business", run: askHowToSaveAnEmail,
  }), []);

  if (!open) return null;
  const close = () => setOpen(false);
  return (
    <ModalCard labelledBy={headingId} testId="save-an-email-help" onClose={close}>
      <h2 id={headingId}>{INBOX_WORDS.saveAnEmail}</h2>
      <p>{INBOX_WORDS.saveAnEmailOff}</p>
      <div className="action-bar">
        <SecondaryButton label="Close" onClick={close} />
        {/* Not a primary button: the record page behind the dialog already has its one. */}
        <SecondaryButton label={INBOX_WORDS.openInbox} onClick={() => { close(); navigate(CAPTURE_INBOX_PATH); }} />
      </div>
    </ModalCard>
  );
}

export default function CaptureSession({ signIn }: { signIn: BackendDoorOptions }) {
  const client = useMemo(() => createCaptureClient(signIn), [signIn]);
  useEffect(() => startSessionTick(client, announceInboxChanged), [client]);
  useHeaderCount(client);
  return <SaveAnEmailHelp />;
}
