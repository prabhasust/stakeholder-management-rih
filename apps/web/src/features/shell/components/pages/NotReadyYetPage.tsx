// A page the user's roles allow but no feature has built yet (F-010 FR-008).
import { PageMessage } from "../../../../shared/shell/PageMessage";
import { SHELL_MESSAGES } from "../../../../shared/shell/shell-messages";
import { GoHomeLink } from "./GoHomeLink";

export function NotReadyYetPage() {
  return <PageMessage text={SHELL_MESSAGES.notReadyYet.text} action={<GoHomeLink />} />;
}
