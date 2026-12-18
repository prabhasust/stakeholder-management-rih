// Which issue screen an address shows. The one on-demand entry to the issue screens: one entry costs the app's first load less than
// one for each screen (F-010's budget).
import type { IssueAddress } from "./issue-paths";
import { IssueForm } from "./IssueForm";
import { IssueListPage } from "./IssueListPage";
import { IssuePage } from "./IssuePage";

/** The `key` starts a screen afresh when the address moves to another issue. */
export default function IssueScreens({ address }: { address: IssueAddress }) {
  if (address.page === "new") return <IssueForm key="new-issue" />;
  if (address.page === "edit") return <IssueForm key={address.id} id={address.id} />;
  if (address.page === "issue") return <IssuePage key={address.id} id={address.id} />;
  return <IssueListPage />;
}
