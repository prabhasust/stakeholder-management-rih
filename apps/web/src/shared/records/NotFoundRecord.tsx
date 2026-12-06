// What a record page shows for a record that does not exist and for one the user may not open (F-013 FR-020, FS-ACC-04):
// the same words and the same link to Home, so the page never says which of the two it was.
import { InAppLink } from "../components/InAppLink";
import { problemMessage } from "./problem-messages";
import "../components/primitives.css";

export function NotFoundRecord() {
  const message = problemMessage("not_found", "read");
  return (
    <div data-testid="record-not-found" className="state-panel">
      {message.lines.map((line) => <p key={line}>{line}</p>)}
      <InAppLink path="/">Go to Home</InAppLink>
    </div>
  );
}
