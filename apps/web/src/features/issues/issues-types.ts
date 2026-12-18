// F-022: the shapes of the issue doors, as `contracts/issues-positions-bff.openapi.yaml` gives them (IssueCard, IssueView,
// IssueCreate, IssueChange, IssuePrefill). Written by hand: `npm run generate:api-types` could not be run in the build session
// (the generator needs approval) and does not yet list this contract. A person can replace this file with the generated one;
// the names are the contract's.
import type { IssueTypeCode } from "./issue-words";

/** The sensitivity levels as the backend sends them (contract `Sensitivity`). */
type SensitivityLevel = "general" | "sensitive" | "restricted";

export type IssueStatus = "open" | "closed";

export interface HubUserRef { id: string; displayName: string }
export interface RoleRef { id: string; name: string; side: "stakeholder" | "client"; retired: boolean }

export interface IssueCard {
  id: string; title: string; issueType: IssueTypeCode; status: IssueStatus; owner: HubUserRef; sensitivity: SensitivityLevel;
}
export interface IssueCardPage { items: IssueCard[]; nextCursor?: string }

export interface LinkedPerson { person: string; displayName: string; role: RoleRef; organisation: { id: string; name: string } | null }
export interface LinkedInteraction { id: string; title: string | null; date: string | null }
export interface LinkedPosition {
  id: string; title: string; positionType: string; viewerStatus: string; approvedWording: string | null; proposed: boolean;
}
export type IssueAction = "edit" | "close" | "reopen" | "link" | "new-position";

export interface IssueView {
  id: string; version: string; title: string; issueType: IssueTypeCode; status: IssueStatus; owner: HubUserRef;
  description?: string | null; stateOfPlay: string | null; category?: string | null; sensitivity: SensitivityLevel;
  people: LinkedPerson[]; interactions: LinkedInteraction[]; positions: LinkedPosition[]; allowedActions: IssueAction[];
  notLinked?: Array<{ person: string; role: string; outcome: "not_saved" | "not_confirmed" }>;
}

export interface IssuePrefill {
  interaction: { id: string; title: string };
  people: Array<{ person: string; displayName: string; role: RoleRef }>;
}

export type IssueLinkRequest = { person: string; role: string } | { interaction: string } | { position: string };

export interface IssueCreate {
  title: string; issueType: IssueTypeCode; stateOfPlay: string; description?: string; category?: string;
  sensitivity: SensitivityLevel; fromInteraction?: string; links?: IssueLinkRequest[];
}
export interface IssueChange {
  title?: string; issueType?: IssueTypeCode; stateOfPlay?: string; description?: string | null; category?: string | null; status?: IssueStatus;
}
