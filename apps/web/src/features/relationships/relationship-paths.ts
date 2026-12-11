// The addresses of the priority screens (F-025 contracts/relationship-screens-ui.md UI-02). The list and the map share one
// path and differ by `?view=map`; the heat map and the needs-attention list have paths of their own.
import { recordPathOf } from "../register/register-paths";
import type { StakeholderRef } from "./relationship-client";

export const PRIORITY_PATH = "/priority-map";
export const PRIORITY_MAP_ADDRESS = "/priority-map?view=map";
export const HEAT_MAP_PATH = "/priority-map/heat-map";
export const NEEDS_ATTENTION_PATH = "/priority-map/needs-attention";

export type RelationshipPage = "list" | "map" | "heat-map" | "needs-attention";

/** Which screen an address shows, or undefined when the priority screens have none there (the shell's not found). */
export function relationshipPageOf(path: string, search: string): RelationshipPage | undefined {
  if (path === PRIORITY_PATH) return new URLSearchParams(search).get("view") === "map" ? "map" : "list";
  if (path === HEAT_MAP_PATH) return "heat-map";
  if (path === NEEDS_ATTENTION_PATH) return "needs-attention";
  return undefined;
}

/** The page of one stakeholder, which is F-014's. */
export function stakeholderPathOf(stakeholder: Pick<StakeholderRef, "kind" | "id">): string {
  return recordPathOf(stakeholder.kind, stakeholder.id);
}

/** The list, narrowed to one power and interest: where a crowded map point sends the user. Only these two numbers are in the address. */
export function listFilteredByPlace(power: number, interest: number): string {
  return `${PRIORITY_PATH}?power=${power}&interest=${interest}`;
}
