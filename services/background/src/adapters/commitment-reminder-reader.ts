// The commitment reminder reader (F-021 FR-016; DEC-F021-01 option A, narrowed; CR-F021-06): reads what the reminder rule
// needs from CON-08 as the reminder check's own identity, in two steps.
//   Step 1: each open or in-progress commitment's facts, the people it names as informed, and the setting row.
//   Step 2: the title, for general commitments only.
// It never reads a description, closure note, link or history, and it writes nothing. Who may open a commitment is decided
// by packages/access-model from the named user's groups and the access settings, the same question the backend asks.
import { accessOf, decideAction, type UserAccess } from "../../../../packages/access-model";
import { addDaysTo, type ReminderCommitment, type ReminderSource } from "../../../../packages/commitment-rules";
import type { ReminderCheckCallContext, ReminderCheckPort, ReminderFacts } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { createAccessSettingsReader, type SettingsListStore } from "../../../bff/src/access/access-settings-reader";
import { factsOf } from "../../../bff/src/access/record-facts";
import type { CommitmentReminderSourceFactory } from "../domain/ports/commitment-reminder-source";
import { StoreCallFailed } from "./dataverse-store-call";

/** The rule asks for commitments due this many days either side of the day (contracts/commitment-reminders.md). */
const WINDOW_DAYS = 60;

export interface CommitmentReminderReaderDependencies {
  port: ReminderCheckPort;
  /** The call context of the reminder check, made once from the identity the catalogue lists. */
  context: () => ReminderCheckCallContext;
  /** The access settings rows, read at the start of each run. */
  settingsStore: SettingsListStore;
  /** The groups a hub user is in now, or nothing for a user the directory does not know (no access, fail closed). */
  groupsOf: (hubUserId: string) => Promise<readonly string[] | undefined>;
  /**
   * Whether the consulted users are read (F-032 CR-F032-03, FS-COM-02). The catalogue lists "the consulted and informed relationships" for
   * step 1, so this is on unless a caller turns it off; with it off, consulted users are never read and no reminder reaches them.
   */
  readConsulted?: boolean;
}

/** The value of a successful read, or a thrown `StoreCallFailed` that names the operation and the category only. */
function valueOf<T>(result: ConnectorResult<T>): T {
  if (result.status === "failure") throw new StoreCallFailed(result.operation, result.error.category);
  return result.value;
}

const dueWithin = (facts: ReminderFacts, day: string) => facts.dueDate >= addDaysTo(day, -WINDOW_DAYS) && facts.dueDate <= addDaysTo(day, WINDOW_DAYS);

export function createCommitmentReminderReader(dependencies: CommitmentReminderReaderDependencies): CommitmentReminderSourceFactory {
  const { port, context, settingsStore, groupsOf } = dependencies;
  const readConsulted = dependencies.readConsulted ?? true;
  return {
    async openForRun() {
      const settings = await createAccessSettingsReader().read(settingsStore);
      const factsById = new Map<string, ReminderFacts>();
      const accessByUser = new Map<string, UserAccess>();

      /** A named user's access now. A user the directory does not know has none; settings that cannot be read give none to anyone. */
      async function accessOfUser(hubUserId: string): Promise<UserAccess> {
        const known = accessByUser.get(hubUserId);
        if (known) return known;
        const groups = await groupsOf(hubUserId);
        const access = accessOf(groups === undefined ? undefined : [...groups], settings.kind === "store-unavailable" ? { kind: "unusable", problems: [] } : settings, hubUserId);
        accessByUser.set(hubUserId, access);
        return access;
      }

      const source: ReminderSource = {
        scheduleText: async () => valueOf(await port.readReminderSetting(context())),

        async commitmentsAround(day) {
          const inWindow = valueOf(await port.readReminderFacts(context())).filter((facts) => dueWithin(facts, day));
          const titles = valueOf(await port.readReminderTitles(context(), inWindow.filter((facts) => facts.sensitivity === "general").map((facts) => facts.id)));
          const commitments: ReminderCommitment[] = [];
          for (const facts of inWindow) {
            factsById.set(facts.id, facts);
            // The informed and the consulted users are asked for together: the consulted read is F-032's, and asking one after the
            // other doubled the time of the whole check, which a manual start through job control then met still running (skipped-overlap).
            const [informedRead, consultedRead] = await Promise.all([
              port.readReminderInformed(context(), facts.id),
              readConsulted ? port.readReminderConsulted(context(), facts.id) : undefined,
            ]);
            commitments.push({
              id: facts.id, title: facts.sensitivity === "general" ? titles[facts.id] ?? null : null, dueDate: facts.dueDate, dueDateSetOn: facts.dueDateSetOn,
              // The store leaves `removal` out of a row that was never removed; the rule's "not removed" is null.
              status: facts.status, removal: facts.removal ?? null, sensitivity: facts.sensitivity, owner: facts.responsiblePerson,
              informed: valueOf(informedRead),
              consulted: consultedRead === undefined ? [] : valueOf(consultedRead), scope: facts.scope,
            });
          }
          return commitments;
        },

        async mayOpen(hubUserId, commitment) {
          const facts = factsById.get(commitment.id);
          if (!facts) return false;
          return decideAction(await accessOfUser(hubUserId), "view", factsOf("commitment", facts as unknown as Record<string, unknown>)).allowed;
        },
      };
      return source;
    },
  };
}
