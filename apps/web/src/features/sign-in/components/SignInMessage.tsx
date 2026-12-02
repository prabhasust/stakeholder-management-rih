// One plain-English message about the sign-in (FR-008, NFR-001). Render only.
import { messageFor } from "../sign-in-messages";
import type { Situation } from "../../../shared/situation";

export function SignInMessage({ situation, retryAfterSeconds }: { situation: Situation; retryAfterSeconds?: number }) {
  // The slow notice is shown while sign-in goes on, so it is a status; every other message is a problem to read now.
  const role = situation === "slow_notice" ? "status" : "alert";
  return <p role={role} className="sign-in-message">{messageFor(situation, { retryAfterSeconds })}</p>;
}
