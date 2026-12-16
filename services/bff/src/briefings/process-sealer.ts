// F-030 (ADR-F030-01): the one sealer of this process. Its key is 32 random bytes made the first time it is asked for, held in memory
// only, never written or logged. A restart makes a new key, so every earlier seal ends (data-model section 6: "Brief me again").
import { createSealer, type Sealer } from "./seal";

let sealer: Sealer | undefined;

export function processSealer(): Sealer {
  sealer ??= createSealer();
  return sealer;
}
