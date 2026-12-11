// F-027 T051 (FR-017, FR-020; contracts/dashboards-ui.md section 4): one download at a time. A second press while one is
// on its way is ignored; a failure keeps nothing and is handed back to be shown.
import { useRef, useState } from "react";
import { RecordsProblem } from "../../shared/records/records-client";
import type { ReportFile } from "./reports-client";

/** Hands the file to the browser to save, through a link that is clicked once and thrown away. */
function saveFile({ fileName, content }: ReportFile): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(content);
  link.download = fileName;
  link.click();
  // The browser reads the address after the click returns, so it is released on the next turn.
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

export type DownloadKind = "export" | "board-pack";

export function useReportDownload() {
  const [busy, setBusy] = useState<DownloadKind>();
  const [problem, setProblem] = useState<RecordsProblem>();
  // State is read late: a quick double press would see "not busy" twice, a ref does not.
  const isRunning = useRef(false);

  const download = async (kind: DownloadKind, request: () => Promise<ReportFile>) => {
    if (isRunning.current) return;
    isRunning.current = true;
    setBusy(kind);
    setProblem(undefined);
    try {
      saveFile(await request());
    } catch (error) {
      setProblem(error instanceof RecordsProblem ? error : new RecordsProblem("unavailable"));
    } finally {
      isRunning.current = false;
      setBusy(undefined);
    }
  };

  return { busy, problem, download, clearProblem: () => setProblem(undefined) };
}
