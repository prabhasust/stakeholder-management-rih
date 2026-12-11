// F-035 T037 (FR-003, FR-009; CR-F035-03; data-model.md section 2): what a changing door adds to its change set so the change
// shows in the activity feed. `entryFor` builds the one activity entry of a change, with the caller as actor, or gives nothing
// when `activityWriteOf` writes none (an update of opinion fields only). The door puts the entry in the SAME change set as the
// change, so the change and its entry are saved together or not at all.
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import { hubUserNamesOf, UNNAMED_HUB_USER } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import { activityWriteOf, type ActivityChange } from "./activity-writes";

/** What a door names about its change; the caller, the time and the table of the record are filled in here. */
export type DoorChange = Omit<ActivityChange, "actor" | "occurredOn">;

/** The caller as `activityWriteOf` takes them: their id from the token and their name as the hub knows it. */
async function callerOf(reader: RegisterReader): Promise<ActivityChange["actor"]> {
  const user = await reader.user();
  const names = await hubUserNamesOf(reader, [user.hubUserId]);
  // A name that could not be read is the neutral wording, never a failed change (the entry still names the caller by id).
  return { hubUserId: user.hubUserId, name: names.ok ? names.value(user.hubUserId).displayName : UNNAMED_HUB_USER };
}

/** The entries of these changes, as create writes, in the order given; a change that writes no entry adds none. */
export async function entriesFor(reader: RegisterReader, changes: readonly DoorChange[], now: Date): Promise<ChangeSetWrite[]> {
  if (changes.length === 0) return [];
  const actor = await callerOf(reader);
  const entries = changes.map((change) => activityWriteOf({ ...change, actor, occurredOn: now.toISOString() }));
  return entries.filter((entry): entry is ChangeSetWrite => entry !== undefined);
}
