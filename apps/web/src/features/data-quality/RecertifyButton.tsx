// F-031 T068 (FR-006, UI-06): the Recertify button of a list row. One press is one user action: one POST on the version the list read
// (If-Match), through F-013's `useSave`, so a retry of the same press never recertifies twice. A refusal is told in the words of
// `dataQualityMessage` and the list is read again on a conflict.
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { dataQualityMessage, DATA_QUALITY_WORDS } from "../../shared/data-quality/data-quality-words";
import { formatDate } from "../../shared/format/date-time";
import { useSave } from "../../shared/records/useSave";
import type { DataQualityItem } from "./data-quality-client";
import { useDataQualityClient } from "./data-quality-client-hooks";

interface Props {
  item: DataQualityItem;
  /** Called with the words to show after the press, and whether the list must be read again. */
  onResult: (message: string, changed: boolean) => void;
}

export function RecertifyButton({ item, onResult }: Props) {
  const client = useDataQualityClient();
  const { state, save } = useSave();

  async function recertify() {
    let next: string | null = null;
    const results = await save([{
      id: "recertify", label: "Recertify", value: item.version,
      send: async (idempotencyKey) => { next = (await client.recertify(item.recordType, item.id, item.version, idempotencyKey)).nextReviewDate; },
    }]);
    const failed = results?.find((entry) => entry.result.state === "failed")?.result;
    if (failed?.state === "failed") {
      const words = dataQualityMessage({ kind: failed.kind, field: failed.field, detail: failed.detail }).lines.join(" ");
      onResult(words, failed.kind === "conflict");
    } else if (results !== undefined) {
      onResult(DATA_QUALITY_WORDS.recertified(next === null ? "" : formatDate(`${next}T00:00:00Z`)), true);
    }
  }

  return <SecondaryButton label={state.saving ? "Saving" : "Recertify"} onClick={() => { void recertify(); }} disabled={state.saving} />;
}
