// The data quality section of a record page, loaded when the page shows it (F-031 FR-001). The record pages are part of the first load, and
// F-010's budget (180,000 bytes gzip) leaves no room for the section's client, words and loader, so they load apart. Until they have, the
// page shows nothing in that place, which is also what it shows when the read is refused or fails.
import { lazy, Suspense } from "react";

const RecordDataQualityLoader = lazy(() => import("./RecordDataQualityLoader"));

interface Props {
  recordType: "person" | "organisation";
  id: string;
  version: string;
}

export function RecordDataQualityLazy(props: Props) {
  return <Suspense fallback={null}><RecordDataQualityLoader {...props} /></Suspense>;
}
