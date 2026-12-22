// The Policy watch screen an address names (F-045 W1, W2). Loaded on demand by `policy-watch-registrations.tsx`, which passes the address
// as written: reading it here keeps the address rules out of the app's first load.
import { ErrorState } from "../../shared/components/ErrorState";
import { WATCH_WORDS } from "./policy-watch-messages";
import { policyWatchPageOf } from "./policy-watch-paths";
import { WatchItemPage } from "./WatchItemPage";
import { WatchListPage } from "./WatchListPage";

export default function PolicyWatchScreens({ path }: { path: string }) {
  const address = policyWatchPageOf(path);
  if (address === undefined) return <ErrorState message={WATCH_WORDS.notFound} />;
  return address.page === "list" ? <WatchListPage /> : <WatchItemPage itemId={address.itemId} />;
}
