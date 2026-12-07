// How the hover preview card gets its facts (F-050 FR-016, FR-027; ADR-F050-03). The card never calls a service itself: the
// register feature gives a loader here that asks the backend-for-frontend for `view=card`, and every name link under it can
// open a preview. Where no loader is given (a screen outside the register's session), a name link is a plain link.
import { createContext, useContext } from "react";
import type { TrustFacts } from "../records/records-client";
import type { StatusTone } from "./status-tones";

/** The facts of one preview card, in words the card shows. A masked field is named in `maskedFields` and has no value here. */
export interface PreviewData {
  kind: "person" | "organisation";
  id: string;
  name: string | null;
  positionTitle?: string | null;
  organisationName?: string | null;
  /** An organisation's type in words: "Agency". */
  organisationType?: string | null;
  /** The organisation this one is part of, the nearest one the user may open. */
  parentName?: string | null;
  status?: { tone: StatusTone; word: string };
  ownerName?: string | null;
  sensitivity: string;
  trust: TrustFacts;
  maskedFields: readonly string[];
}

/** Reads one card. Rejects with a RecordsProblem: `not_found` is shown as the not-found words, any other as the error state. */
export type PreviewLoader = (kind: "person" | "organisation", id: string) => Promise<PreviewData>;

const PreviewLoaderContext = createContext<PreviewLoader | undefined>(undefined);

export const PreviewLoaderProvider = PreviewLoaderContext.Provider;

/** The loader of the current session, or undefined when there is none. */
export function usePreviewLoader(): PreviewLoader | undefined {
  return useContext(PreviewLoaderContext);
}
