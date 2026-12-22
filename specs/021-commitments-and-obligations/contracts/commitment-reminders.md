# Contract — the commitment reminder answer (F-021 works it out; F-032 sends)

**Status**: Proposal for G3. The rule and its interface are ready for review. **The service read is Open:
DEC-F021-01** (ADR-F021-04).

**Source**: FR-013 to FR-016; Story 4 sc. 1 to 7, 9 to 11; G2 approval condition 1 (9 Dec 2026); FS-COM-03, FS 5.4,
FS-NOT-01 @ Functional Specification v1.5; SYS-003 `data_classes: general` @ integration-catalogue.yaml v2.7.0;
`data-model.md` §4; ADR-F021-03.

## What it is
The answer to one question: "which reminders are due on Canberra day X, and to whom". It is worked out on each call by
`packages/commitment-rules/due-reminders.ts` and never stored. F-021 sends nothing.

F-032 reads the answer, under the background service's identity, and delivers it in Teams and email (Q1, confirmed at
G2; G2 condition 5).

## Interface (`packages/commitment-rules/due-reminders.ts`)

```ts
/** One commitment as the rule needs it. Nothing else is read for a reminder. */
export interface ReminderCommitment {
  id: string;
  /** Read only when sensitivity is general (two-step read, DEC-F021-01 option A, narrowed); null otherwise. */
  title: string | null;
  dueDate: string;            // "YYYY-MM-DD"
  dueDateSetOn: string;       // "YYYY-MM-DD"; reminder days before it are never due
  status: "open" | "in-progress" | "done" | "cancelled";
  removal: "archived" | "soft-deleted" | null;
  sensitivity: "general" | "sensitive" | "restricted";
  owner: string;              // hub user id (responsiblePerson)
  informed: readonly string[];// hub user ids
  /** F-032 CR-F032-03: hub user ids; from the overdue step on a consulted user is treated as informed (R-4). Left out means none. */
  consulted?: readonly string[];
  /** F-032 CR-F032-03: the commitment's scope, carried to the reminder so the notification job can decide whether Teams may be told. */
  scope?: string;
}

/** Where the rule gets its inputs. The background adapter reads CON-08 under the listed use (CR-F021-06). */
export interface ReminderSource {
  /** The setting row's text, or undefined when there is no row or it could not be read. */
  scheduleText(): Promise<string | undefined>;
  /** Open, active commitments whose due date is within 60 days either side of `day`. */
  commitmentsAround(day: string): Promise<readonly ReminderCommitment[]>;
  /** Whether this hub user, with their current access, may open the commitment (F-006 accessOfNamedUser + mayOpen). */
  mayOpen(hubUserId: string, commitment: ReminderCommitment): Promise<boolean>;
}

export type ReminderKind = "due-in-days" | "due-tomorrow" | "due-today" | "overdue";

export interface Reminder {
  commitmentId: string;
  path: string;               // "/my-commitments/<id>"
  kind: ReminderKind | null;  // null unless sensitivity is general (security lead, plan gate feedback 1)
  days: number | null;        // days before (positive) or after (negative) the due date; 0 on the day; null unless general
  title: string | null;       // null unless sensitivity is general (G2 condition 1)
  dueDate: string | null;     // null unless sensitivity is general (G2 condition 1)
  recipients: readonly string[]; // hub user ids only, class general; never names or emails
  sensitivity: "general" | "sensitive" | "restricted"; // F-032 CR-F032-03: never null; an unknown value is given as "restricted"
  scope: string;              // F-032 CR-F032-03: never null; a label, not content
  notRemindedCount: number;   // named users left out because they may not open it; never who
}

export interface ReminderAnswer {
  day: string;                // the Canberra day asked, "YYYY-MM-DD"
  scheduleReadable: boolean;
  reminders: readonly Reminder[];
}

export function dueRemindersOn(day: string, source: ReminderSource): Promise<ReminderAnswer>;
```

## Rules
- **R-1 Schedule.** The schedule is read with `readReminderSchedule(text)` against `reminder-schedule.schema.json`. A
  missing, non-JSON or invalid value gives `scheduleReadable: false` and **no reminders**.
- **R-2 Which commitments.** Only open commitments count: status `open` or `in-progress`, with `removal` null. Done,
  cancelled, soft-deleted and archived commitments never have a reminder.
- **R-3 Which day.** Let D be the due date and k = X − D in days. Nothing is due if X < `dueDateSetOn`, so a passed day
  is never made up.
  - If k is in `offsetsDays`: the kind is `due-today` for k = 0, `due-tomorrow` for k = −1, and otherwise `due-in-days`
    with `days` = −k.
  - If k > 0, `overdueEveryDays` = n is not null, and k mod n = 0: the kind is `overdue`, with `days` = −k.
  - Otherwise there is no reminder for that day.
- **R-4 Who.**
  - The owner always gets the reminder.
  - Each informed user also gets it, but only for kind `overdue`.
  - Each consulted user also gets it, but only for kind `overdue`: a consulted user is treated as informed (F-032
    CR-F032-03, spec A-03, FS-COM-02). Before the due date consulted users never get it.
  - Each person is listed once per reminder, even when they are owner, informed and consulted at once.
  - Each recipient is kept only if `mayOpen` is true. The others are counted in `notRemindedCount` and never named.
  - A reminder left with no recipient is not returned.
- **R-5 What it carries.**
  - For a `general` commitment: `commitmentId`, `path`, `kind`, `days`, `title`, `dueDate`, `recipients` and
    `notRemindedCount`.
  - For a `sensitive` or `restricted` commitment: **only its reference (`commitmentId`) and a link (`path`)**, plus
    `recipients` and `notRemindedCount`. `kind`, `days`, `title` and `dueDate` are all null: no kind, no days, no title,
    no description (G2 condition 1, narrowed by the security lead at plan gate feedback 1; Story 4 sc. 11).
  - Which day a commitment is due is still worked out (R-3), so the reminder is raised on the right day; it is just not
    carried when the commitment is above general.
  - Every reminder, whatever its sensitivity, also carries `sensitivity` and `scope` (F-032 CR-F032-03): two labels the
    notification job needs to decide whether Teams may be told. They are never null, so a reminder holds nine fields.
  - Never the description, closure note, links, people or stakeholder names (FR-015).
- **R-6 Order.** By due date, then `commitmentId`, then kind.
- **R-7 Same answer.** The same day with the same store state gives the identical answer (FR-014; NFR-INT-03).
- **R-8 Recipient data.** Recipient data is hub user ids only, class general (G2 condition 1).

## Guarantees F-021 gives
- **G-1**: the rule is pure and has one definition. The backend, the background check and F-032 all call
  `dueRemindersOn`.
- **G-2**: under the default schedule, the answer for every day T−1 to T+21 equals the answer key (TS-15, TS-16).
- **G-3**: the background check (CR-F021-06, only after DEC-F021-01) does three things:
  - runs daily, and on job control's "run now";
  - records counts only in run history, and sends nothing;
  - raises one support alert when `scheduleReadable` is false.

## What F-032 must do (OI-F021-07; named for its plan, not built here)
- Read the answer through `dueRemindersOn` under the background service's listed identity, never as a user's kept
  reply.
- Decide each recipient again at delivery time (the commitment's sensitivity may have been raised).
- Deliver to hub users only. Apply mute choices (FS 6.17). Meet NFR-PERF-08.
- Keep its own delivery state, so a repeated run does not send twice, by its own change request. F-021 stores none.
- Put no title, kind or number of days into a Teams or email message for a commitment above general: the message holds
  its reference and link only, as R-5 holds.

## Status of the service read
**DEC-F021-01 decided: option A, narrowed (security lead, plan gate feedback 1).** The service read is a **two-step
read**: it returns `title` only where sensitivity is `general`; for every other commitment it reads only `id`, owner, due
date, status and sensitivity. The integration catalogue still lists one CON-08 service use only, the directory sync. The
owner will edit `integration-catalogue.yaml` with the wording in `connector-impact.md` before G4. Until the catalogue
lists it:
- FR-016 and Story 4 sc. 10 are not satisfied;
- only the rule and its unit and contract tests are built.

## Sources used
As `plan.md` "Sources used".
