// The interaction types the form offers (F-016 T043; FR-026, SC-009; CR-F016-07). They are read from the door each time
// the form opens, so a type the hub administrator has just added is offered and a retired one is not.
import { useEffect, useState } from "react";
import type { Choice } from "../register/register-form-parts";
import { useInteractionClient } from "./interaction-session";

/** The choices so far, whether they could not be read, and a way to read them again. */
export interface TypeChoices {
  choices: readonly Choice[];
  failed: boolean;
  tryAgain: () => void;
}

export function useTypeChoices(): TypeChoices {
  const client = useInteractionClient();
  const [choices, setChoices] = useState<readonly Choice[]>([]);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let current = true;
    setFailed(false);
    client.listInteractionTypes().then(
      (list) => { if (current) setChoices(list.types.map((type) => ({ value: type.code, label: type.name }))); },
      // Said on the form: with no list nothing can be chosen, so silence would look like "there are no types".
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [client, tries]);
  return { choices, failed, tryAgain: () => setTries((count) => count + 1) };
}
