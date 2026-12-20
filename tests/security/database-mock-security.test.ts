// F-042 T013 (NFR-INT-09, SIM-M365-04, FS-ACC-03): T-ID-02 for the database mock (WM-01).
import { describeIdentityChecks } from "../helpers/wider-identity-cases";
import { startDatabaseMock } from "../helpers/wider-mock-harness";

describeIdentityChecks("database mock", "database", "/db/reference/projects", () => startDatabaseMock());
