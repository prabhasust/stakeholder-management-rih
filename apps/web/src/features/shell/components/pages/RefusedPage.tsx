// The page for an address the user's roles do not allow (F-010 FR-007, FR-030). It shows the role text and a way home, and
// nothing else: no record, no hint whether anything exists at the address (threat T-02).
import type { HubRoleId } from "../../../../../../../packages/navigation-catalogue";
import { PageMessage } from "../../../../shared/shell/PageMessage";
import { refusedMessage } from "../../../../shared/shell/refused-message";
import { GoHomeLink } from "./GoHomeLink";

export function RefusedPage({ rolesNeeded }: { rolesNeeded: readonly HubRoleId[] }) {
  return <PageMessage text={refusedMessage(rolesNeeded)} action={<GoHomeLink />} />;
}
