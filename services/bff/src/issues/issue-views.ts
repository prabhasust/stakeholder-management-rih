// F-022 T028 (FR-004, FR-005; contracts/issues-positions-bff.openapi.yaml IssueCard, IssueView): the shapes an issue door
// replies with, and the functions that make the card of a list row. Plain data: the reads that fill a page are in issue-page.ts.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { Sensitivity } from "../../../../packages/access-model";
import type { HubUserRef } from "../register/register-views";
import type { OrganisationRef } from "../register/visible-organisation";
import type { RoleRef } from "../risks/risk-reference";
import type { ViewerStatus } from "../positions/viewer-status";
import { issueStatusOf, type IssueStatus } from "./issue-status";

export type IssueType = "issue" | "opportunity" | "sensitivity" | "emerging-topic";
export const ISSUE_TYPES: readonly IssueType[] = ["issue", "opportunity", "sensitivity", "emerging-topic"];

export interface IssueCard {
  id: string; title: string; issueType: IssueType; status: IssueStatus; owner: HubUserRef; sensitivity: Sensitivity;
}
export interface LinkedPerson { person: string; displayName: string; role: RoleRef; organisation: OrganisationRef | null }
export interface LinkedInteraction { id: string; title: string | null; date: string | null }
export interface LinkedPosition {
  id: string; title: string; positionType: string; viewerStatus: ViewerStatus; approvedWording: string | null; proposed: boolean;
}
export type IssueAction = "edit" | "close" | "reopen" | "link" | "new-position";
export interface NotLinked { person: string; role: string; outcome: "not_saved" | "not_confirmed" }
export interface IssueView extends Omit<IssueCard, "owner"> {
  version: string; owner: HubUserRef; description: string | null; stateOfPlay: string | null; category: string | null;
  people: LinkedPerson[]; interactions: LinkedInteraction[]; positions: LinkedPosition[]; allowedActions: IssueAction[];
  /** Only on a createIssue reply, and only when some people could not be linked. */
  notLinked?: NotLinked[];
}

/** The fields a card and a list filter read. */
export const ISSUE_CARD_FIELDS = ["title", "issueType", "status", "responsiblePerson", "scope", "sensitivity", "stateOfPlay", "modifiedOn", "state"];

/** The fields the page reads besides the card's. */
export const ISSUE_PAGE_FIELDS = [...ISSUE_CARD_FIELDS, "description", "category"];

export const textOrNull = (value: unknown): string | null => (typeof value === "string" && value !== "" ? value : null);

/** One row of a list, for an issue the viewer has just been allowed to read. */
export function issueCardOf(row: StoredRecord, ownerRef: (hubUserId: string) => HubUserRef): IssueCard {
  return {
    id: row.id, title: String(row.title ?? ""), issueType: row.issueType as IssueType, status: issueStatusOf(row.status),
    owner: ownerRef(String(row.responsiblePerson)), sensitivity: row.sensitivity as Sensitivity,
  };
}
