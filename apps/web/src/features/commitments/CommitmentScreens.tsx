// Which commitment screen an address shows. This is the one on-demand entry to the commitment screens: one entry costs the
// app's first load less than one for each screen (F-010's budget). Each screen task adds its screen here.
import type { CommitmentAddress } from "./commitment-paths";
import { CommitmentForm } from "./CommitmentForm";
import { CommitmentRecordPage } from "./CommitmentRecordPage";
import { CommitmentsPage } from "./CommitmentsPage";
import { RemovedCommitmentsPage } from "./RemovedCommitmentsPage";

/** The `key` starts a screen afresh when the address moves to another commitment. */
export default function CommitmentScreens({ address }: { address: CommitmentAddress }) {
  if (address.page === "new") return <CommitmentForm key="new-commitment" />;
  if (address.page === "edit") return <CommitmentForm key={address.id} id={address.id} />;
  if (address.page === "removed") return <RemovedCommitmentsPage />;
  if (address.page === "record") return <CommitmentRecordPage key={address.id} id={address.id} />;
  return <CommitmentsPage />;
}
