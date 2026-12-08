// What the interaction form may offer, from `listInteractionTypes` (F-016 FR-013, FR-016, FR-026, SC-009; CR-F016-07,
// CR-F016-08): the active types, the teams and levels this user may create at, and the text fields hidden from them.
// It is read each time the form opens, so a type just added is offered and a change of access is followed.
import { useEffect, useState } from "react";
import type { Choice } from "../../shared/theme-components/form-fields";
import type { InteractionTypeList } from "./interaction-client";
import { useInteractionClient } from "./interaction-session";

/** The choices so far, whether they are on the way or could not be read, and a way to read them again. */
export interface TypeChoices {
  choices: readonly Choice[];
  /** Undefined until read. Empty when the user may not create an interaction. */
  creationChoices: InteractionTypeList["creationChoices"] | undefined;
  /** Undefined until read: until then no text box can safely be offered on a new interaction. */
  hiddenFields: InteractionTypeList["hiddenFields"] | undefined;
  isLoading: boolean;
  failed: boolean;
  tryAgain: () => void;
}

export function useTypeChoices(): TypeChoices {
  const client = useInteractionClient();
  const [list, setList] = useState<InteractionTypeList | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let current = true;
    setFailed(false);
    client.listInteractionTypes().then(
      (read) => { if (current) setList(read); },
      // Said on the form: with no list nothing can be chosen, so silence would look like "there are no types".
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [client, tries]);
  return {
    choices: list?.types.map((type) => ({ value: type.code, label: type.name })) ?? [],
    creationChoices: list?.creationChoices,
    hiddenFields: list?.hiddenFields,
    isLoading: list === undefined && !failed,
    failed,
    tryAgain: () => setTries((count) => count + 1),
  };
}
