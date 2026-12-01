// The pack identity as the configuration holds it, so a test never carries a pack version of its own.
import { readFileSync } from "node:fs";

const config = JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packId: string; packVersion: string };

export const PACK_ID = config.packId;
export const PACK_VERSION = config.packVersion;
