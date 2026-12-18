// F-031 T069 (FR-001, FR-005, FR-007): reads one record's data quality as the signed-in user and shows the shared section. It is placed on
// the person and organisation record pages. A refused or failed read shows nothing: the page never says why (the record page has
// already decided whether the user may open the record), and nothing is guessed.
import { useEffect, useState } from "react";
import { RecordDataQualitySection } from "../../shared/data-quality/RecordDataQualitySection";
import type { RecordDataQuality } from "./data-quality-client";
import { useOptionalDataQualityClient } from "./data-quality-client-hooks";

interface Props {
  recordType: "person" | "organisation";
  id: string;
  /** The record's version: when it changes (after a save), the section reads again. */
  version: string;
}

export function RecordDataQualityLoader({ recordType, id, version }: Props) {
  const client = useOptionalDataQualityClient();
  const [data, setData] = useState<RecordDataQuality | undefined>(undefined);
  useEffect(() => {
    if (client === undefined) return;
    let current = true;
    client.getRecord(recordType, id).then((read) => { if (current) setData(read); }, () => { if (current) setData(undefined); });
    return () => { current = false; };
  }, [client, recordType, id, version]);
  if (data === undefined) return null;
  return <RecordDataQualitySection data={data} />;
}

export default RecordDataQualityLoader;
