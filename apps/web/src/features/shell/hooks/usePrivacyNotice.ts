// Whether the privacy notice must be shown, and whether the hub may show yet (F-010 FR-022, NFR-PRV-06; threats P-02,
// P-03, P-05). The notice opens on the first sign-in on this browser. Only "I understand" records it, as
// `srih.privacyNoticeSeen=yes` in localStorage; closing it any other way (Escape) records nothing and the hub stays
// hidden (decision I4). If storage is blocked, the notice shows at every sign-in: it fails toward showing.
import { useCallback, useState } from "react";
import { PRIVACY_NOTICE_SEEN_KEY } from "../../../shared/shell/browser-marks";

function readSeen(): boolean {
  try {
    return window.localStorage.getItem(PRIVACY_NOTICE_SEEN_KEY) === "yes";
  } catch {
    return false;
  }
}

function writeSeen(): void {
  try {
    window.localStorage.setItem(PRIVACY_NOTICE_SEEN_KEY, "yes");
  } catch {
    // Storage is blocked: the acceptance holds for this session only, and the notice shows again next time.
  }
}

export interface PrivacyNoticeState {
  /** The person has accepted the notice, on this browser before or in this session. Until then the hub stays hidden. */
  accepted: boolean;
  /** The notice dialog is open. */
  open: boolean;
  show: () => void;
  accept: () => void;
  /** Closed without accepting (Escape): nothing is recorded. */
  dismiss: () => void;
}

export function usePrivacyNotice(): PrivacyNoticeState {
  const [accepted, setAccepted] = useState(readSeen);
  const [open, setOpen] = useState(() => !accepted);

  const show = useCallback(() => setOpen(true), []);
  const dismiss = useCallback(() => setOpen(false), []);
  const accept = useCallback(() => {
    writeSeen();
    setAccepted(true);
    setOpen(false);
  }, []);

  return { accepted, open, show, accept, dismiss };
}
