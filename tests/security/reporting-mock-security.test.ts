// F-042 T015 (NFR-INT-10, SIM-M365-04, FS-RPT-04): T-ID-02 for the reporting mock (WM-01).
import { describeIdentityChecks } from "../helpers/wider-identity-cases";
import { startReportingMock } from "../helpers/wider-mock-harness";

describeIdentityChecks("reporting mock", "reporting", "/reporting/reports/RPT-EXEC-001", () => startReportingMock());
