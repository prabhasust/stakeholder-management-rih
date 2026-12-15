// The one capture setting the web app needs (FR-009; data-model "Settings"): how often a signed-in session asks for a
// matching run. It is held between 5 and 15 minutes whatever is stored, so a meeting is offered well within 30.
import type { RegisterReader } from "../register/register-reads";

const SESSION_TICK_SETTING = "capture.sessionTickMinutes";
const USUAL_MINUTES = 10;
const FEWEST_MINUTES = 5;
const MOST_MINUTES = 15;

/** The minutes a stored setting stands for. Anything that is not a whole number gives the usual 10. */
export function sessionTickMinutesOf(stored: string | undefined): number {
  const minutes = Number(stored);
  if (!stored || !Number.isInteger(minutes)) return USUAL_MINUTES;
  return Math.min(Math.max(minutes, FEWEST_MINUTES), MOST_MINUTES);
}

export async function sessionTickMinutes(reader: RegisterReader): Promise<number> {
  return sessionTickMinutesOf(await reader.settingText(SESSION_TICK_SETTING));
}
