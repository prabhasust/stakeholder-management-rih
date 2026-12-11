// The Migration review screen an address names (F-033 UI-01, UI-03). Loaded on demand by `migration-registrations.tsx`.
import { BatchListPage } from "./BatchListPage";
import { BatchPage } from "./BatchPage";
import type { MigrationAddress } from "./migration-paths";

export default function MigrationScreens({ address }: { address: MigrationAddress }) {
  return address.page === "list" ? <BatchListPage /> : <BatchPage batchId={address.batchId} />;
}
