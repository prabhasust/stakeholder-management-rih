// The issues or the interactions related to a risk (F-023 FR-008, FR-016; UI-02), with their title and status, and for
// someone who may change the risk, linking and unlinking one.
import { useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { useRecordsSession } from "../../shared/records/records-context";
import { statusWord } from "../../shared/records/RecordHeader";
import { Card } from "../../shared/theme-components/Card";
import type { RelatedRecord, RiskRecordView } from "./risk-client";
import { RISK_WORDS } from "./risk-messages";
import { RecordSearch, type FoundRecord } from "./RecordSearch";
import { RiskDialog } from "./RiskDialog";
import type { RiskListProps } from "./RiskPeople";

const KIND_OF = {
  issue: { heading: "Issues", word: "issue", titleField: "title" },
  interaction: { heading: "Interactions", word: "interaction", titleField: "subject" },
} as const;

type RelatedTable = keyof typeof KIND_OF;

const nameOf = (record: RelatedRecord) => record.title ?? "Title hidden";

function LinkRecordDialog({ table, risk, onSaved, onReload, onClose }: RiskListProps & { table: RelatedTable; onClose: () => void }) {
  const { client } = useRecordsSession();
  const [record, setRecord] = useState<FoundRecord>();
  const { word, titleField } = KIND_OF[table];

  async function findRecords(keyword: string): Promise<FoundRecord[]> {
    const { page } = await client.searchRecords(table, { keyword, fields: [titleField, "status"] });
    return page.records.map((found) => ({ id: found.id, name: String(found.fields[titleField] ?? found.displayName ?? "Title hidden") }));
  }

  return (
    <RiskDialog
      testId={`risk-link-${table}-dialog`} title={`Link an ${word} to this risk`} confirm={`Link ${word}`} door="addRiskRelation"
      ready={record !== undefined}
      write={() => ({ method: "POST", path: `/${risk.id}/related`, body: { table, record: record!.id } })}
      onDone={(reply) => { onClose(); onSaved(reply as RiskRecordView); }}
      onClose={onClose} onReload={() => { onClose(); onReload(); }}
    >
      <RecordSearch label={`Search ${word}s`} search={findRecords} chosen={record} onChoose={setRecord} />
    </RiskDialog>
  );
}

export function RiskRelated({ table, risk, onSaved, onReload }: RiskListProps & { table: RelatedTable }) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<RelatedRecord>();
  const { heading, word } = KIND_OF[table];
  const records = risk.related.filter((record) => record.table === table);
  const count = table === "issue" ? risk.counts.issues : risk.counts.interactions;
  const mayLink = risk.riskActions.mayLink;
  return (
    <Card kind={table} title={`${heading} (${count})`} testId={`risk-${table}s-card`}
      aside={mayLink ? <SecondaryButton label={`Link ${word}`} onClick={() => setAdding(true)} /> : undefined}>
      {records.length === 0 ? <p className="risk-text">{RISK_WORDS.noneYet}</p> : (
        <ul className="risk-list">
          {records.map((record) => (
            <li key={record.relationId}>
              <span className="risk-entry">
                <span>{nameOf(record)}</span>
                {record.status !== null && <span>{statusWord(record.status)}</span>}
              </span>
              {mayLink && (
                <button type="button" className="button-secondary" aria-label={`Unlink ${nameOf(record)}`} onClick={() => setRemoving(record)}>Unlink</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {adding && <LinkRecordDialog table={table} risk={risk} onSaved={onSaved} onReload={onReload} onClose={() => setAdding(false)} />}
      {removing && (
        <RiskDialog
          testId="risk-unlink-dialog" title={`Unlink ${nameOf(removing)} from this risk?`} confirm="Unlink" door="endRiskRelation"
          write={() => ({ method: "POST", path: `/${risk.id}/related/${removing.relationId}/end`, ifMatch: removing.version })}
          onDone={(reply) => { setRemoving(undefined); onSaved(reply as RiskRecordView); }}
          onClose={() => setRemoving(undefined)} onReload={() => { setRemoving(undefined); onReload(); }}
        />
      )}
    </Card>
  );
}
