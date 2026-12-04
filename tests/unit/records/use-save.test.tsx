// @vitest-environment jsdom
// F-013 FR-024, FR-025, Story 4 scenarios 4, 5 and 10 (PR feedback 1, B5 and W1): the save indicator belongs to
// useSave, so "Saved" is cleared the moment any save starts and shown only when every call of the action was saved;
// and Save again with unchanged values after a failure reuses each call's idempotency key, so a change the hub could
// not confirm is never applied twice.
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { RecordsProblem } from "../../../apps/web/src/shared/records/records-client";
import { SaveIndicatorProvider } from "../../../apps/web/src/shared/records/save-indicator";
import { useSave, type SaveCall } from "../../../apps/web/src/shared/records/useSave";

/** A call that records every key it was sent with and answers with the next planned outcome. */
function plannedCall(id: string, value: string, outcomes: Array<"ok" | RecordsProblem>, keys: string[]): SaveCall {
  return {
    id, label: id, value,
    send: async (key) => {
      keys.push(key);
      const outcome = outcomes.shift() ?? "ok";
      if (outcome !== "ok") throw outcome;
    },
  };
}

/** useSave inside a save indicator; `shown` holds every status the indicator was given, in order. */
function renderWithIndicator() {
  const shown: string[] = [];
  const wrapper = ({ children }: { children: ReactNode }) => <SaveIndicatorProvider onChange={(words) => shown.push(words)}>{children}</SaveIndicatorProvider>;
  const { result } = renderHook(() => useSave(), { wrapper });
  return { result, shown };
}

describe("B5 the save indicator belongs to useSave", () => {
  it("fr_025 shows Saved only after every call of the action was saved", async () => {
    const { result, shown } = renderWithIndicator();
    await act(async () => { await result.current.save([plannedCall("title", "A", ["ok"], [])]); });
    expect(shown).toEqual(["", "Saved"]);
  });

  it("fr_025 clears Saved when a later save starts, and a failed save never shows it", async () => {
    const { result, shown } = renderWithIndicator();
    await act(async () => { await result.current.save([plannedCall("title", "A", ["ok"], [])]); });
    await act(async () => { await result.current.save([plannedCall("title", "B", [new RecordsProblem("throttled")], [])]); });
    expect(shown).toEqual(["", "Saved", ""]);
    expect(shown.at(-1)).toBe("");
  });

  it("fr_027 a multi-call action where one call failed does not show Saved", async () => {
    const { result, shown } = renderWithIndicator();
    await act(async () => {
      await result.current.save([plannedCall("title", "A", ["ok"], []), plannedCall("stateOfPlay", "B", [new RecordsProblem("conflict")], [])]);
    });
    expect(shown).toEqual([""]);
  });

  it("fr_025 Try again that saves the failed call shows Saved", async () => {
    const { result, shown } = renderWithIndicator();
    await act(async () => { await result.current.save([plannedCall("title", "A", [new RecordsProblem("unavailable"), "ok"], [])]); });
    await act(async () => { await result.current.tryAgain(); });
    expect(shown).toEqual(["", "", "Saved"]);
  });
});

describe("W1 Save again with unchanged values reuses the idempotency key", () => {
  it("fr_024 after could not confirm, saving the same value again sends the same key", async () => {
    const { result } = renderWithIndicator();
    const keys: string[] = [];
    await act(async () => { await result.current.save([plannedCall("title", "A", [new RecordsProblem("outcome_unknown")], keys)]); });
    await act(async () => { await result.current.save([plannedCall("title", "A", ["ok"], keys)]); });
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });

  it("fr_024 a changed value is a new change, with a new key", async () => {
    const { result } = renderWithIndicator();
    const keys: string[] = [];
    await act(async () => { await result.current.save([plannedCall("title", "A", [new RecordsProblem("outcome_unknown")], keys)]); });
    await act(async () => { await result.current.save([plannedCall("title", "B", ["ok"], keys)]); });
    expect(keys[1]).not.toBe(keys[0]);
  });

  it("fr_024 after a saved action, saving again is a new action with a new key", async () => {
    const { result } = renderWithIndicator();
    const keys: string[] = [];
    await act(async () => { await result.current.save([plannedCall("title", "A", ["ok"], keys)]); });
    await act(async () => { await result.current.save([plannedCall("title", "A", ["ok"], keys)]); });
    expect(keys[1]).not.toBe(keys[0]);
  });
});
