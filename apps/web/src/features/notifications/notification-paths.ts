// Where an entry opens (F-032 FR-012). The backend gives each entry a short address of one word and an id (`/risks/<id>`), because the
// contract's pattern allows no more; the web app turns it into the real screen's address. Access is checked again on opening, so a
// wrong or stale address can only show "not found", never a record the person may not open.
import { CAPTURE_INBOX_PATH } from "../capture/capture-paths";
import { recordPathOf } from "../register/register-paths";
import type { NotificationItem } from "./notifications-client";

const ID = /^\/[a-z-]+\/([0-9a-f-]{36})$/i;

/** The screen address of one entry. A path that does not fit the contract's pattern opens nothing special: the home page. */
export function addressOfEntry(item: Pick<NotificationItem, "recordKind" | "recordPath">): string {
  const id = ID.exec(item.recordPath)?.[1];
  if (id === undefined) return "/";
  if (item.recordKind === "person") return recordPathOf("person", id);
  if (item.recordKind === "organisation") return recordPathOf("organisation", id);
  return item.recordPath;
}

/** The capture summary links to the capture inbox, whatever short address the backend gave. */
export const captureSummaryAddress = (): string => CAPTURE_INBOX_PATH;
