// The two signals every watch item shows (F-045 contracts/policy-watch-ui.md section 2, NFR-UX-04): its kind and, for a consultation,
// whether it is Open or Closed. Each is an icon and a word together, so colour is never the signal.
import { Icon, type IconName } from "../../shared/components/Icon";
import { StatusPill } from "../../shared/components/StatusPill";
import type { ConsultationStatus, WatchItemKind } from "./policy-watch-client";
import "../../shared/theme-components/home-look.css";
import { WATCH_WORDS } from "./policy-watch-messages";

const KINDS: Record<WatchItemKind, { word: string; icon: IconName }> = {
  policy_item: { word: WATCH_WORDS.kindPolicyItem, icon: "briefings" },
  consultation: { word: WATCH_WORDS.kindConsultation, icon: "workshop" },
};

export const kindIcon = (kind: WatchItemKind): IconName => KINDS[kind].icon;

export function WatchKind({ kind }: { kind: WatchItemKind }) {
  return (
    <span data-testid="watch-kind" className="icon-word">
      <Icon name={KINDS[kind].icon} />
      <span>{KINDS[kind].word}</span>
    </span>
  );
}

/** Open or Closed; a policy item has no status, so it shows nothing. */
export function WatchStatus({ status }: { status: ConsultationStatus | undefined }) {
  if (status === undefined) return null;
  return status === "open" ? <StatusPill tone="good" word={WATCH_WORDS.statusOpen} /> : <StatusPill tone="cooling" word={WATCH_WORDS.statusClosed} />;
}
