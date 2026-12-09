// How a feature puts a line in Home's hero (F-021 CR-F021-05; F-051 FR-041). It follows the card registry's rule: a feature
// registers a `load` that reads its own door as the signed-in user, and Home draws only what that returns. A part with nothing
// to say (null or empty), a refused read and a failed read all draw nothing, and one part never hides another's line.
export interface HomeHeroPart {
  id: string;
  /** The line to draw, or null when there is nothing to say (a count of none, a user who may not see the records). */
  load: () => Promise<string | null>;
}

const ID = /^[a-z0-9-]{1,60}$/;
const parts = new Map<string, HomeHeroPart>();

/** Adds one part. A second part with the same id replaces the first. Returns the way to take it away. */
export function registerHomeHeroPart(part: HomeHeroPart): () => void {
  if (!ID.test(part.id)) throw new Error("A Home hero part needs an id of a to z, 0 to 9 and hyphens.");
  parts.set(part.id, part);
  return () => {
    if (parts.get(part.id) === part) parts.delete(part.id);
  };
}

/** The parts in the order they were registered. */
export function homeHeroPartsOf(): HomeHeroPart[] {
  return [...parts.values()];
}

/** Runs each part's load once. Whatever the failure, it is not told to the user: a hero line is a convenience, the cards say more. */
export async function loadHomeHeroLines(heroParts: readonly HomeHeroPart[]): Promise<string[]> {
  const outcomes = await Promise.allSettled(heroParts.map((part) => part.load()));
  return outcomes.flatMap((outcome) => (outcome.status === "fulfilled" && outcome.value !== null && outcome.value !== "" ? [outcome.value] : []));
}
