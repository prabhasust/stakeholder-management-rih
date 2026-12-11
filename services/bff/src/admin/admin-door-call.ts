// F-034: what an administration door is given and gives back. Kept apart from the routes so the doors and the route table
// do not import each other. The services, outcomes and kept replies are the register's (F-014), so every feature answers alike.
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";

export type AdminOperation =
  | "listAdminSettings" | "changeAdminSetting" | "readSetting" | "readUsageReport" | "readSuccessMeasures" | "addManualMeasureResult";

export interface AdminRoute {
  operation: AdminOperation;
  /** A setting key or a measure id, as sent; each door checks its own against the contract. */
  key?: string;
  measure?: string;
}

/** What the server gives the doors. Later doors add their own services (the count-only reader, the clock). */
export type AdminDoorServices = RegisterDoorServices & {
  /** Where the one `setting_unreadable` line goes. Without it the line goes to standard output, as the access diagnostics do. */
  writeDiagnosticLine?: (line: string) => void;
  /** The hub clock the usage report names the current week by. Without it, the system clock. */
  now?: () => Date;
};
export type AdminDoorOutcome = RegisterDoorOutcome;
export type AdminDoorCall = Omit<RegisterDoorCall, "route"> & { route: AdminRoute };
export type AdminDoor = (services: AdminDoorServices, call: AdminDoorCall) => Promise<AdminDoorOutcome>;
