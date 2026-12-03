// The address path now showing, kept up to date as the user moves (F-010 FR-001).
import { useSyncExternalStore } from "react";
import { currentPath, subscribeToPath } from "../../../shared/shell/routing";

export function useCurrentPath(): string {
  return useSyncExternalStore(subscribeToPath, currentPath, () => "/");
}
