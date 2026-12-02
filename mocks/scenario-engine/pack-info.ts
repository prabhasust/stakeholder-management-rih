// Which synthetic pack a run used. The pack identifier is the only thing about the data that console output may carry.
import { readFileSync } from "node:fs";

let cachedPack: { packId: string; packVersion: string } | undefined;

function pack(): { packId: string; packVersion: string } {
  cachedPack ??= JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { packId: string; packVersion: string };
  return cachedPack;
}

export const packVersion = (): string => pack().packVersion;

/** `<id>@<version>`. */
export function packIdentifier(): string {
  return `${pack().packId}@${pack().packVersion}`;
}
