// An address that is no page of the hub, shown inside the shell (F-010 FR-013).
import { PageMessage } from "../../../../shared/shell/PageMessage";
import { SHELL_MESSAGES } from "../../../../shared/shell/shell-messages";
import { GoHomeLink } from "./GoHomeLink";

export function NotFoundPage() {
  return <PageMessage text={SHELL_MESSAGES.notFound.text} action={<GoHomeLink />} />;
}
