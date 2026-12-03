// The link to Home on a message page: it moves without a page load (F-010 FR-008, FR-013, FR-014, FR-030).
// `PageMessage` marks it as the message's action.
import type { MouseEvent } from "react";
import { navigate } from "../../../../shared/shell/routing";

export function GoHomeLink() {
  function goHome(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    navigate("/");
  }
  return <a href="/" onClick={goHome}>Go to Home</a>;
}
