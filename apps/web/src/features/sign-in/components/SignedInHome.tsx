// What a signed-in user sees: their own name and groups, and a way to sign out (FR-001, FR-004). Render only.
import type { SignedInUser } from "../../../shared/signed-in-user";

export function SignedInHome({ user, onSignOut }: { user: SignedInUser; onSignOut: () => void }) {
  return (
    <main data-testid="hub-content" className="signed-in-home">
      <h1>Signed in</h1>
      <p>Name: <span data-testid="user-name">{user.displayName}</span></p>
      <p>Account: {user.userPrincipalName}</p>
      <h2>Your groups</h2>
      <ul>
        {user.groupIds.map((groupId) => <li key={groupId}>{groupId}</li>)}
      </ul>
      <button type="button" onClick={onSignOut}>Sign out</button>
    </main>
  );
}
