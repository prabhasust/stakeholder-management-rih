// How a register screen shows a read that is not ready yet: F-013's loading state, or F-013's read message with
// "Try again" where the message offers it. Nothing of a failed reply is shown (no partial page).
import type { ReactNode } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { problemMessage } from "../../shared/records/problem-messages";
import type { ReadState } from "./useRegisterRead";

export function ReadStateView<T>({ state, tryAgain, children }: { state: ReadState<T>; tryAgain: () => void; children: (value: T) => ReactNode }) {
  if (state.status === "loading") return <LoadingState />;
  if (state.status === "failed") {
    const message = problemMessage(state.kind, "read");
    return <ErrorState message={message.lines.join(" ")} onTryAgain={message.action === "try_again" ? tryAgain : undefined} />;
  }
  return <>{children(state.value)}</>;
}
