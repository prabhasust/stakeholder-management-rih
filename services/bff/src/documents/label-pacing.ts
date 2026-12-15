// F-024 (FR-003; coordinator decision of 10 Dec 2026 on T048): storing a file keeps its label calls within the label
// connector's limit. The connector (CON-12, called by F-007's store step) allows 10 requests a second, and each stored
// file makes two: the sensitivity label, then the retention label. Files stored one after another (the 10 a capture
// confirm tries, or uploads close together) can use that up, and the label step then answers `throttled`.
// The limit is not raised and nothing is queued: the store waits as long as the connector asks and stores once more under
// the same id, which finds the same file and only labels it. A second throttled reply is reported like any other label
// failure (`stored_label_not_applied`), and the user or the next retry tries the label again.
import type { StoreOutcome } from "../../../../connectors/document-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { GatewayStoreInput, UserDocuments } from "./documents-gateway";

/** How long the label connector asks a caller to wait once its 10 requests a second are used. */
export const LABEL_LIMIT_WAIT_MILLISECONDS = 1_000;

/** Stores a file through the gateway as the user; when its labels were throttled, waits once and stores it again. */
export async function storeWithLabelPacing(documents: Pick<UserDocuments, "storeDocument">, input: GatewayStoreInput): Promise<ConnectorResult<StoreOutcome>> {
  const stored = await documents.storeDocument(input);
  if (stored.status !== "success" || stored.value.labelFailure !== "throttled") return stored;
  await new Promise((resolve) => setTimeout(resolve, LABEL_LIMIT_WAIT_MILLISECONDS));
  return documents.storeDocument(input);
}
