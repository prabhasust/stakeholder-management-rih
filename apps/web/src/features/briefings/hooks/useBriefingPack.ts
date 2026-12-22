// F-030 T033 (FR-018, FR-019; contracts/briefing-page-ui.md section 3 and invariants 2, 3): the pack the page shows and what a person can
// do with it. The pack and its seal are held in this component's memory only: nothing goes to localStorage, sessionStorage, IndexedDB, a
// cookie, the address or the history state, so a reload loses the pack (the page says so). The page shows the service's values for
// `canMarkReviewed` and `canExport`; this hook never works them out.
import { useCallback, useEffect, useRef, useState } from "react";
import { RecordsProblem } from "../../../shared/records/records-client";
import type { BriefingClient, BriefingPack, GenerateInput } from "../api/briefing-client";
import { keepAiWords } from "./keep-ai-words";

export type PackState =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "ready"; pack: BriefingPack; generatedAt: Date }
  | { phase: "failed"; problem: RecordsProblem };

/** A failure of one action on a pack that is on screen (the pack stays shown). */
export interface ActionFailure { problem: RecordsProblem }

const asProblem = (error: unknown): RecordsProblem => (error instanceof RecordsProblem ? error : new RecordsProblem("unavailable"));

export interface UseBriefingPack {
  state: PackState;
  /** Set while a review, an AI line action or an export is in flight. */
  busy: boolean;
  actionFailure: ActionFailure | undefined;
  generate: (input: GenerateInput) => Promise<void>;
  markReviewed: () => Promise<void>;
  act: (lineId: string, action: "confirm" | "edit" | "remove", text?: string) => Promise<void>;
  exportAs: (format: "docx" | "pdf") => Promise<void>;
  reset: () => void;
}

/** Hands a file to the browser as a download. Nothing is kept: the address is released as soon as the click is made. */
function saveToDisk(blob: Blob, fileName: string): void {
  if (typeof URL.createObjectURL !== "function") return;
  const address = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = address;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(address);
}

export function useBriefingPack(client: BriefingClient): UseBriefingPack {
  const [state, setState] = useState<PackState>({ phase: "idle" });
  const [busy, setBusy] = useState(false);
  const [actionFailure, setActionFailure] = useState<ActionFailure | undefined>(undefined);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Leaving or reloading the tab while a pack is shown asks first (FR-018): the pack is not kept anywhere.
  const showing = state.phase === "ready";
  useEffect(() => {
    if (!showing) return undefined;
    const ask = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [showing]);

  const generate = useCallback(async (input: GenerateInput) => {
    setState({ phase: "loading" });
    setActionFailure(undefined);
    try {
      setState({ phase: "ready", pack: await client.generate(input), generatedAt: new Date() });
    } catch (error) {
      setState({ phase: "failed", problem: asProblem(error) });
    }
  }, [client]);

  /** Runs one action on the pack on screen; a pack in the reply replaces it, a failure leaves it as it was. */
  const onPack = useCallback(async (run: (pack: BriefingPack) => Promise<BriefingPack | undefined>) => {
    const current = stateRef.current;
    if (current.phase !== "ready") return;
    setBusy(true);
    setActionFailure(undefined);
    try {
      const next = await run(current.pack);
      if (next !== undefined) setState({ phase: "ready", pack: keepAiWords(current.pack, next), generatedAt: current.generatedAt });
    } catch (error) {
      setActionFailure({ problem: asProblem(error) });
    } finally {
      setBusy(false);
    }
  }, []);

  const markReviewed = useCallback(() => onPack((pack) => client.markReviewed(pack.seal)), [client, onPack]);
  const act = useCallback((lineId: string, action: "confirm" | "edit" | "remove", text?: string) =>
    onPack((pack) => client.actOnAiLine({ seal: pack.seal, lineId, action, ...(text === undefined ? {} : { text }) })), [client, onPack]);
  const exportAs = useCallback((format: "docx" | "pdf") => onPack(async (pack) => {
    // The words of confirmed AI lines travel with the request, because the seal holds none (FR-019).
    const confirmedTexts = pack.sections.flatMap((section) => section.lines)
      .filter((line) => line.kind === "ai" && line.state === "ai-confirmed")
      .map((line) => ({ lineId: line.lineId, text: line.text }));
    const file = await client.exportPack({ seal: pack.seal, format, confirmedTexts });
    saveToDisk(file.blob, file.fileName);
    return undefined;
  }), [client, onPack]);

  /** Drops the pack on screen, so the person can choose filters again. Nothing was kept, so nothing else is cleared. */
  const reset = useCallback(() => { setState({ phase: "idle" }); setActionFailure(undefined); }, []);

  return { state, busy, actionFailure, generate, markReviewed, act, exportAs, reset };
}
