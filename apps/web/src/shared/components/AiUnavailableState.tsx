// The "AI unavailable" state (F-013 FR-014, Story 7 scenario 7; NFR-AVL-10): shown in place of content that comes from
// AI when the assistant cannot answer. It says so in words and takes only its own place, so the rest of the page still
// works: it is not a dialog and holds no control that blocks the page.
import { Icon } from "./Icon";

/** The words of the state, from the building-blocks contract. */
export const AI_UNAVAILABLE_MESSAGE = "AI is not available right now. The rest of this page still works.";

/** The AI unavailable message with the AI icon. */
export function AiUnavailableState() {
  return (
    <p>
      <Icon name="ai" />
      {AI_UNAVAILABLE_MESSAGE}
    </p>
  );
}
