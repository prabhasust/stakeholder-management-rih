// F-030 (FR-010, FR-023, FR-037, DEC-F030-03; data-model section 7): whether the AI lines of a briefing pack may be asked for. Two things decide:
// the AI switch and the briefing field mode (F-019), read as the signed-in user on every request, and the interim gate below. Until the
// owner decides DEC-F030-03 and CR-F030-04 no AI line can be made: the gate is shut, generate sends nothing to the assistant, and a person who
// would have been offered AI lines is told they are not available (notice `ai-unavailable`). PROPOSAL: the gate is a function, so T020 opens it in one place.
import { readAiFieldMode } from "../assistant/ai-controls-routes";
import { readAiSwitch } from "../assistant/ai-switch";
import type { PackNotice } from "./briefing-messages";
import type { BriefingDoorCall, BriefingDoorServices } from "./briefing-doors";

/** Whether an AI line may be asked for at all. False until T020 builds the assistant call and the person's decision allows it. */
export function aiLinesAllowed(): boolean {
  return false;
}

/** What the two settings say: AI lines are `on` (switch on and mode suggest), `off`, or the settings `unreadable` (the door then answers 503). */
export type AiSetting = "on" | "off" | "unreadable";

/** The switch `ai.enabled` and the mode of `briefing-pack.body`, read as the user. Either one off makes AI off; a failed read is `unreadable`. */
export async function readAiSetting(services: BriefingDoorServices, call: BriefingDoorCall): Promise<AiSetting> {
  const token = services.access.storeTokenFor(call.claims);
  if (token === undefined) return "unreadable";
  const store = services.access.gateway.forUser({ reference: call.claims.oid, token }, call.requestId);
  const [aiSwitch, mode] = [await readAiSwitch(store), await readAiFieldMode(store, "briefing-pack", "body")];
  if (aiSwitch.kind === "unavailable" || mode === "unavailable") return "unreadable";
  return aiSwitch.enabled && mode === "suggest" ? "on" : "off";
}

/**
 * The notice that says why a pack has no AI lines, or none. The role comes first: a person who is never offered AI lines is told so whatever
 * the switch says; then the switch or mode being off; then the interim gate.
 */
export function aiNoticesOf(mayCreate: boolean, setting: "on" | "off"): PackNotice[] {
  if (!mayCreate) return ["ai-not-for-role"];
  if (setting === "off") return ["ai-switched-off"];
  return aiLinesAllowed() ? [] : ["ai-unavailable"];
}
