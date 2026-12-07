// What a page shows when something is not as expected (F-010 FR-008, FR-013, FR-016): one message and its action, in a
// card like every other screen (F-051 FR-056). The words come from shell-messages.ts or refused-message.ts; no code,
// stack trace or record identifier is ever shown.
import type { ReactNode } from "react";
import { Card } from "../theme-components/Card";
import { Page } from "../theme-components/Page";

export function PageMessage({ text, action }: { text: string; action: ReactNode }) {
  return (
    <Page>
      <Card>
        <div className="page-message">
          <p data-testid="page-message">{text}</p>
          <div data-testid="message-action">{action}</div>
        </div>
      </Card>
    </Page>
  );
}
