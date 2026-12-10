// F-025 T055: the read of one stakeholder's assessments, shared by every part of a record page that draws from it
// (assessments-store.ts). `reload` asks again, after an assessment is saved.
import { useCallback, useSyncExternalStore } from "react";
import { assessmentsNow, attachAssessments, reloadAssessments, type AssessmentsRead } from "./assessments-store";
import type { StakeholderKind } from "./relationship-client";
import { useRelationshipClient } from "./relationship-session";

export function useStakeholderAssessments(kind: StakeholderKind, id: string): { read: AssessmentsRead; reload: () => void } {
  const client = useRelationshipClient();
  const subscribe = useCallback((listener: () => void) => attachAssessments(client, kind, id, listener), [client, kind, id]);
  const read = useSyncExternalStore(subscribe, () => assessmentsNow(kind, id));
  const reload = useCallback(() => reloadAssessments(client, kind, id), [client, kind, id]);
  return { read, reload };
}
