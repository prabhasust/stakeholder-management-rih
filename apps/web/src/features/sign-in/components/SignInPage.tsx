// The sign-in page (FR-001, FR-010): one control, no password field, no other way in. Render only.
import type { Situation } from "../../../shared/situation";
import { SignInMessage } from "./SignInMessage";

export interface SignInPageProps {
  onSignIn: () => void;
  busy: boolean;
  situation?: Situation;
  retryAfterSeconds?: number;
}

export function SignInPage({ onSignIn, busy, situation, retryAfterSeconds }: SignInPageProps) {
  return (
    <section aria-labelledby="sign-in-heading" className="sign-in-page">
      <h1 id="sign-in-heading">Stakeholder Relationship Intelligence Hub</h1>
      {situation && <SignInMessage situation={situation} retryAfterSeconds={retryAfterSeconds} />}
      <button type="button" onClick={onSignIn} disabled={busy}>Sign in with your organisation account</button>
    </section>
  );
}
