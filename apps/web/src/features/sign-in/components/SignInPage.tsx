// The sign-in page (FR-001, FR-010): one control, no password field, no other way in. Render only.
// F-051 FR-037: it is one centred card on the canvas, with no sidebar or header.
import { PrimaryButton } from "../../../shared/components/PrimaryButton";
import type { Situation } from "../../../shared/situation";
import { Card } from "../../../shared/theme-components/Card";
import { ProductMark } from "../../shell/components/ProductMark";
import { SignInMessage } from "./SignInMessage";
import "./sign-in.css";

export interface SignInPageProps {
  onSignIn: () => void;
  busy: boolean;
  /** True when the sign-in has taken longer than slowNoticeSeconds. */
  slow?: boolean;
  situation?: Situation;
  retryAfterSeconds?: number;
  /** From the profile. Without it the mark shows "S", the product's own initial (OI-F051-09). */
  appName?: string;
  logoAltText?: string;
}

export function SignInPage({
  onSignIn, busy, slow, situation, retryAfterSeconds, appName = "S", logoAltText = "Product mark",
}: SignInPageProps) {
  return (
    <div className="sign-in-page">
      <Card testId="sign-in-card">
        <ProductMark appName={appName} altText={logoAltText} />
        <h1>Stakeholder Relationship Intelligence Hub</h1>
        <p className="sign-in-purpose">One trusted place to manage your stakeholder relationships.</p>
        {slow && <SignInMessage situation="slow_notice" />}
        {situation && <SignInMessage situation={situation} retryAfterSeconds={retryAfterSeconds} />}
        {/* In a Teams tab the account is already known, so the button just says "Sign in" (F-018 TM-01). */}
        <PrimaryButton label={situation === "teams_failed" ? "Sign in" : "Sign in with your organisation account"} onClick={onSignIn} disabled={busy} />
      </Card>
    </div>
  );
}
