// The Knowledge sessions screen an address names (F-033 UI-07, UI-08). Loaded on demand by `migration-registrations.tsx`.
// The page is reached only by a data steward or an S&E lead (the navigation item), so the list offers "Plan a session"; the backend
// decides again when a session is planned. A participant is a hub user, so the search lists the hub users the register shows as
// internal people and gives back each one's hub user id, never the person record's.
import type { FoundRecord } from "../risks/RecordSearch";
import { SessionListPage } from "../knowledge/SessionListPage";
import { SessionPage } from "../knowledge/SessionPage";
import { useRegisterClient } from "../register/register-session";
import type { KnowledgeAddress } from "./migration-paths";

export default function KnowledgeScreens({ address }: { address: KnowledgeAddress }) {
  const register = useRegisterClient();
  async function searchParticipants(keyword: string): Promise<FoundRecord[]> {
    const page = await register.searchStakeholders({ keyword, kind: "person" });
    return page.cards.flatMap((card) => {
      const hubUser = (card as { hubUser?: string }).hubUser;
      return hubUser === undefined ? [] : [{ id: hubUser, name: card.displayName }];
    });
  }
  return address.page === "list" ? <SessionListPage canPlan searchParticipants={searchParticipants} /> : <SessionPage sessionId={address.sessionId} />;
}
