// The save indicator of a record page (F-013 FR-025, Story 4 scenarios 4, 5 and 10; PR feedback 1 B5). The page's
// status bar says "Saved" only while it is true: useSave clears it the moment any save starts, from the form or from a
// field edited in place, and says "Saved" only when every call of that action was saved. A screen does not set it.
// Plain TypeScript (createElement, no JSX) because useSave.ts, which reads it, is checked without JSX.
import { createContext, createElement, useContext, type ReactNode } from "react";

/** The words the status bar shows after a save that worked. */
export const SAVED_WORDS = "Saved";

type ShowSaveStatus = (words: string) => void;

const doNothing: ShowSaveStatus = () => undefined;
const SaveIndicatorContext = createContext<ShowSaveStatus>(doNothing);

/** Gives every useSave inside it one place to report to: `onChange("")` when a save starts, `onChange("Saved")` after. */
export function SaveIndicatorProvider({ onChange, children }: { onChange: ShowSaveStatus; children: ReactNode }) {
  return createElement(SaveIndicatorContext.Provider, { value: onChange }, children);
}

/** Where useSave reports; outside a provider nothing is shown. */
export function useSaveIndicator(): ShowSaveStatus {
  return useContext(SaveIndicatorContext);
}
