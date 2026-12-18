// The Policy watch screen an address names (F-045 W1, W2). Loaded on demand by `policy-watch-registrations.tsx`.
import type { PolicyWatchAddress } from "./policy-watch-paths";
import { WatchItemPage } from "./WatchItemPage";
import { WatchListPage } from "./WatchListPage";

export default function PolicyWatchScreens({ address }: { address: PolicyWatchAddress }) {
  return address.page === "list" ? <WatchListPage /> : <WatchItemPage itemId={address.itemId} />;
}
