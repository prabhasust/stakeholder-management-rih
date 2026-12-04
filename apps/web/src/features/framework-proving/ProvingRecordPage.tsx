// The simulated-only proving record page (F-013 DEC-F013-02). Built at T029.
import type { ProvingRecordTable } from "./proving-routes";

export function ProvingRecordPage({ table, id }: { table: ProvingRecordTable; id: string }) {
  return <p data-testid="proving-record" data-table={table} data-record-id={id} />;
}
