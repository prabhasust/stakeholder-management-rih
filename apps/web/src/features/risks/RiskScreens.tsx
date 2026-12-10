// Which risk screen an address shows. This is the one on-demand entry to the risk screens: one entry costs the app's
// first load less than one for each screen (F-010's budget).
import type { RiskAddress } from "./risk-paths";
import { RiskForm } from "./RiskForm";
import { RiskRecordPage } from "./RiskRecordPage";
import { RiskRegisterPage } from "./RiskRegisterPage";

/** The `key` starts a screen afresh when the address moves to another risk. */
export default function RiskScreens({ address }: { address: RiskAddress }) {
  if (address.page === "new") return <RiskForm key="new-risk" />;
  if (address.page === "edit") return <RiskForm key={address.id} id={address.id} />;
  if (address.page === "risk") return <RiskRecordPage key={address.id} id={address.id} />;
  return <RiskRegisterPage />;
}
