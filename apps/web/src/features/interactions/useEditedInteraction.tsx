// The interaction being edited (F-016 UI-02; FR-017, FR-019, FR-028): read when the form opens, and read again after a
// save conflict without losing what the user typed.
import { useEffect, useState } from "react";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import type { InteractionView } from "./interaction-client";
import { valuesOf, type Values } from "./interaction-form-values";
import type { ReloadWords } from "./interaction-messages";
import { useInteractionClient } from "./interaction-session";
import { reapplyTypedValues, type Reapplied } from "./reapply-typed-values";

/** The interaction as last read, and the form values it gave. */
interface Held {
  view: InteractionView;
  before: Values;
}

const kindOf = (failure: unknown): ProblemKind => (failure instanceof RecordsProblem ? failure.kind : "unavailable");

/**
 * @param editId the interaction to edit; undefined for a new one, and then nothing is read
 * @param show   fills the form when the interaction first arrives
 */
export function useEditedInteraction(editId: string | undefined, show: (values: Values) => void) {
  const client = useInteractionClient();
  const [held, setHeld] = useState<Held | undefined>(undefined);
  const [failure, setFailure] = useState<ProblemKind | undefined>(undefined);
  const [isReading, setReading] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (editId === undefined) return;
    let current = true;
    setFailure(undefined);
    client.getInteraction(editId).then(
      (view) => {
        if (!current) return;
        const before = valuesOf(view);
        setHeld({ view, before });
        show(before);
      },
      (problem: unknown) => { if (current) setFailure(kindOf(problem)); },
    );
    return () => { current = false; };
    // `show` only sets the form's values; it is no reason to read again.
  }, [client, editId, attempt]);

  /**
   * Reads the interaction again and puts what the user typed back on top. `typed` is asked once the reply is here, so
   * nothing typed while waiting is lost. Undefined when it could not be read: the form then stays as it was.
   */
  async function readAgain(typed: () => Values, words: ReloadWords): Promise<Reapplied | undefined> {
    if (editId === undefined || held === undefined) return undefined;
    setReading(true);
    setFailure(undefined);
    try {
      const view = await client.getInteraction(editId);
      const latest = valuesOf(view);
      setHeld({ view, before: latest });
      return reapplyTypedValues({ before: held.before, typed: typed(), latest, view, words });
    } catch (problem) {
      setFailure(kindOf(problem));
      return undefined;
    } finally {
      setReading(false);
    }
  }

  return { held, failure, isReading, openAgain: () => setAttempt((count) => count + 1), readAgain };
}
