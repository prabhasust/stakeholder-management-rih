/**
 * HAND-WRITTEN, NOT GENERATED. The generator command (`openapi-typescript`) was refused in this environment, so this file was
 * written by hand from specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml (1.0.0), in the same
 * `components["schemas"]` shape the generator emits. A person should regenerate it and add the matching line to the
 * `generate:api-types` script in package.json:
 *   openapi-typescript specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml -o apps/web/src/features/policy-watch/policy-watch-types.ts
 */

export interface components {
  schemas: {
    WatchItemKind: "policy_item" | "consultation";
    ConsultationStatus: "open" | "closed";
    SubmissionStatus: "received" | "under_review" | "closed";
    /** fresh = read now; failed = the read failed, the stored status is shown; not_checked = not read in this request. */
    ReceiptCheckState: "fresh" | "failed" | "not_checked";
    ReceiptFailureKind: "busy" | "slow" | "unavailable" | "bad_reply";
    Actions: {
      decide: boolean;
      link: boolean;
      unlink: boolean;
      recordReceipt: boolean;
    };
    SourceHealth: {
      lastSuccessAt?: string;
      latestReadFailed: boolean;
    };
    ReceiptView: {
      /** Only for a caller with the Q4 right. */
      receiptId?: string;
      lodgedAt: string;
      status: components["schemas"]["SubmissionStatus"];
      lastCheckedAt: string;
      receiptCheck: components["schemas"]["ReceiptCheckState"];
      failureKind?: components["schemas"]["ReceiptFailureKind"];
      statusStored?: boolean;
      statusNote?: string;
    };
    /** The fields every watch item view shares. */
    WatchItemFields: {
      id: string;
      kind: components["schemas"]["WatchItemKind"];
      title: string;
      organisationName: string;
      publishedAt: string;
      opensAt?: string;
      closesAt?: string;
      consultationStatus?: components["schemas"]["ConsultationStatus"];
    };
    WatchItemSummary: components["schemas"]["WatchItemFields"];
    WatchListRow: components["schemas"]["WatchItemFields"] & {
      suggestionCount: number;
      receipts?: components["schemas"]["ReceiptView"][];
    };
    WatchListPage: {
      items: components["schemas"]["WatchListRow"][];
      nextCursor?: string;
      sourceHealth: components["schemas"]["SourceHealth"];
      /** Filter values, only from items the caller may open. */
      organisations?: string[];
    };
    PersonTarget: {
      personId: string;
      fullName: string;
      positionTitle?: string;
      organisationName: string;
    };
    IssueTarget: {
      issueId: string;
      title: string;
      issueStatus: "open" | "closed";
    };
    Suggestions: {
      people: components["schemas"]["PersonTarget"][];
      issues: components["schemas"]["IssueTarget"][];
      moreNotShown: boolean;
    };
    WatchLinkView: {
      linkId: string;
      version: string;
      linkSource: "suggestion" | "by_hand";
      person?: components["schemas"]["PersonTarget"];
      roleName?: string;
      issue?: components["schemas"]["IssueTarget"];
    };
    WatchItemView: components["schemas"]["WatchItemFields"] & {
      link: string;
      sensitivity: "general" | "sensitive" | "restricted";
      questions?: string[];
      paper?: {
        link: string;
        title: string;
        publishedAt?: string;
      };
      suggestions: components["schemas"]["Suggestions"];
      links: components["schemas"]["WatchLinkView"][];
      receipts: components["schemas"]["ReceiptView"][];
      actions: components["schemas"]["Actions"];
    };
    SuggestionDecision: {
      targetKind: "person" | "issue";
      targetId: string;
      outcome: "accept" | "reject";
      /** Required for accept on a person. */
      role?: string;
    };
    WatchLinkRequest: { person: string; role: string } | { issue: string };
    ReceiptRecordRequest: {
      receiptId: string;
    };
    LinkedWatchItems: {
      items: components["schemas"]["WatchItemSummary"][];
      moreNotShown: boolean;
    };
  };
}
