// The loading state every building block shows while it waits for the backend (F-013 FR-014). Since F-050 it is a skeleton:
// the old name is kept so no merged screen changes. It is marked busy and says "Loading…" in a status region.
import { Skeleton } from "./Skeleton";

/** "Loading…", marked busy for assistive technology, drawn as a quiet list placeholder. */
export function LoadingState() {
  return <Skeleton shape="list" rows={3} />;
}
