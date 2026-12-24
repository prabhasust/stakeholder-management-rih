// The contracts the started system serves, and the ones it does not, each with its reason (F-013 FR-003, FR-030).
// One list read by three checks: the guard (every contract under specs/ is here), the record door convention check
// (every served backend contract follows RDC-01 to RDC-12) and the door inventory (every operation of every served
// contract answers when the system is started). Adding a contract to specs/ without adding it here fails the guard.

/** The started part that answers a contract's operations. */
export type ServingPart = "backend" | "background-service";

export interface ServedContract {
  /** Path from the repository root. */
  path: string;
  servedBy: ServingPart;
  /** The feature that owns the contract. */
  feature: string;
}

export interface ExcludedContract {
  path: string;
  /** Why the started system does not serve it, in plain words. */
  reason: string;
}

export const SERVED_CONTRACTS: readonly ServedContract[] = [
  { path: "specs/004-sign-in-with-entra/contracts/bff-auth.openapi.yaml", servedBy: "backend", feature: "F-004" },
  { path: "specs/006-access-model/contracts/access-bff.openapi.yaml", servedBy: "backend", feature: "F-006" },
  // F-013 T013 (DEC-F013-03): served at the contract's own base, `/bff/v1/…`.
  { path: "specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml", servedBy: "backend", feature: "F-008" },
  // F-009: the refusals added to every /api route (an overlay that adds no route) and the job-control relay routes.
  { path: "specs/009-joiners-movers-and-leavers/contracts/bff-access-change.openapi.yaml", servedBy: "backend", feature: "F-009" },
  { path: "specs/009-joiners-movers-and-leavers/contracts/bff-job-control-relay.openapi.yaml", servedBy: "backend", feature: "F-009" },
  { path: "specs/010-web-app-shell/contracts/bff-me.openapi.yaml", servedBy: "backend", feature: "F-010" },
  { path: "specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml", servedBy: "background-service", feature: "F-012" },
  // F-013 T019: the three read doors.
  { path: "specs/013-record-screens-framework/contracts/records-bff.openapi.yaml", servedBy: "backend", feature: "F-013" },
  // F-014 T016: the register doors (six read doors built; the rest answer 501 until their tasks, T040 for all 19).
  { path: "specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml", servedBy: "backend", feature: "F-014" },
  // F-016: the timeline reads and the interaction doors.
  { path: "specs/016-interaction-history/contracts/interaction-bff.openapi.yaml", servedBy: "backend", feature: "F-016" },
  // F-023 T032: the risk register's doors.
  { path: "specs/023-risk-and-escalation-register/contracts/risk-bff.openapi.yaml", servedBy: "backend", feature: "F-023" },
  // F-025 T037: the relationship doors (assessments, priority list and map, heat map, needs attention, settings).
  { path: "specs/025-priority-relationship-status-and/contracts/relationship-bff.openapi.yaml", servedBy: "backend", feature: "F-025" },
  // F-033 T015: the 24 doors of migration, OneNote import, knowledge sessions and export (each answers 501 until its task builds it).
  { path: "specs/033-migration-import-and-knowledge/contracts/migration-bff.openapi.yaml", servedBy: "backend", feature: "F-033" },
  // F-021 T018: the commitment doors (every operation answers 501 until its door task lands, T061 to T076).
  { path: "specs/021-commitments-and-obligations/contracts/commitment-bff.openapi.yaml", servedBy: "backend", feature: "F-021" },
  // F-024 T042: the document doors (an operation answers 501 until its door task lands, T043 to T091).
  { path: "specs/024-documents-and-correspondence/contracts/document-bff.openapi.yaml", servedBy: "backend", feature: "F-024" },
  // F-026 T026 (CR-F026-04): the accountability view's three read doors (each answers 501 until its door task, T032, T042, T048).
  { path: "specs/026-accountability-view/contracts/accountability-bff.openapi.yaml", servedBy: "backend", feature: "F-026" },
  // F-022 T064: the 25 doors of the issues and message library (issue and position doors, built in Phases 4 to 8 of its tasks).
  { path: "specs/022-issues-positions-and-message/contracts/issues-positions-bff.openapi.yaml", servedBy: "backend", feature: "F-022" },
  // F-027: the dashboard, export, board pack and personal view doors.
  { path: "specs/027-dashboards-and-role-based/contracts/reports-bff.openapi.yaml", servedBy: "backend", feature: "F-027" },
  // F-015 T016 (CR-F015-04 D): the role lens doors (getRoleLensChoices built; the other two answer 501 until their tasks).
  { path: "specs/015-role-lens/contracts/role-lens-bff.openapi.yaml", servedBy: "backend", feature: "F-015" },
  // F-030 T013 (CR-F030-07): the briefing doors (generate, issues and the AI-line action built; review and export T023, meetings T027).
  { path: "specs/030-one-click-briefing-pack/contracts/briefing-bff.openapi.yaml", servedBy: "backend", feature: "F-030" },
  // F-019 T022: the ask route; the AI control routes join it at T029.
  { path: "specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml", servedBy: "backend", feature: "F-019" },
  // F-028 T013 (CR-F028-07): the Ask pane's one new route, the suggested questions.
  { path: "specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml", servedBy: "backend", feature: "F-028" },
  // F-041 T042: the three administrator routes of the SaaS product connector.
  { path: "specs/041-saas-product-connector/contracts/saas-bff.openapi.yaml", servedBy: "backend", feature: "F-041" },
  // F-042 T024: the two reference-data routes (a table page, a named query).
  { path: "specs/042-data-warehouse-database-and/contracts/reference-data-bff.openapi.yaml", servedBy: "backend", feature: "F-042" },
  // F-041 T029: the signed entry point the SaaS product calls.
  { path: "specs/041-saas-product-connector/contracts/saas-webhook.openapi.yaml", servedBy: "backend", feature: "F-041" },
  // F-034 T034: the six administration doors (settings, usage, success measures, manual results).
  { path: "specs/034-administration/contracts/admin-bff.openapi.yaml", servedBy: "backend", feature: "F-034" },
  // F-018 T078: the capture doors and an interaction's document list.
  { path: "specs/018-capture/contracts/capture-bff.openapi.yaml", servedBy: "backend", feature: "F-018" },
  // F-020 T087: the proposal door (finishCaptureFollowUps answers 501 until T052).
  { path: "specs/020-ai-capture-inbound/contracts/ai-capture-bff.openapi.yaml", servedBy: "backend", feature: "F-020" },
  // F-035 T033: the activity feed doors (ten operations; each answers 501 until its door task lands, T041 to T068).
  { path: "specs/035-activity-feed-and-light/contracts/activity-bff.openapi.yaml", servedBy: "backend", feature: "F-035" },
  // F-032 T080: the in-hub list, the unread count, mark read and the channel choices (six operations on five paths).
  { path: "specs/032-notifications/contracts/notifications-bff.openapi.yaml", servedBy: "backend", feature: "F-032" },
  // F-031 T021: the data quality and digest doors (nine operations, all built; the weekly-digest-notices trigger is not served, DEC-F031-01 option A).
  { path: "specs/031-data-quality-stewardship-and/contracts/data-quality-bff.openapi.yaml", servedBy: "backend", feature: "F-031" },
  // F-039 T001: the four Dynamics 365 read doors and the Power App action door (each answers 501 until T036 and T048).
  { path: "specs/039-dynamics-365-power-apps/contracts/f039-bff.openapi.yaml", servedBy: "backend", feature: "F-039" },
  // F-045 T095 (CR-F045-12): the seven policy watch doors (list, item, decide, link, unlink, record receipt, linked-to).
  { path: "specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml", servedBy: "backend", feature: "F-045" },
  // F-029 T014 (CR-F029-07): the assistant interface's two operations (each answers 501 until T023 builds the route).
  { path: "specs/029-assistant-interface-for-other/contracts/assistant-interface.openapi.yaml", servedBy: "backend", feature: "F-029" },
];

// Mock contracts describe a stand-in that the start runs, not a door of the hub; vendor contracts describe the other
// system's interface, which a connector calls and the hub never serves.
export const EXCLUDED_CONTRACTS: readonly ExcludedContract[] = [
  { path: "specs/033-migration-import-and-knowledge/contracts/onenote-graph.openapi.yaml", reason: "Vendor interface: the Microsoft Graph OneNote slice that the notes connector (CON-06) calls; the notes mock copies it." },
  { path: "specs/033-migration-import-and-knowledge/contracts/excel-graph.openapi.yaml", reason: "Vendor interface: the Microsoft Graph Excel and drive slice that the workbooks connector (CON-07) calls; the workbooks mock copies it." },
  { path: "specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml", reason: "Mock contract: the mock control interface every mock offers to tests, not a hub door." },
  { path: "specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml", reason: "Mock contract: the identity mock stands in for Microsoft Entra ID." },
  { path: "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml", reason: "Vendor interface: the Dataverse Web API slice that the record store connector calls." },
  { path: "specs/006-access-model/contracts/record-store-access.openapi.yaml", reason: "Vendor interface: F-006's overlay on the Dataverse Web API slice, called by the connector." },
  { path: "specs/016-interaction-history/contracts/record-store-hidden-links.openapi.yaml", reason: "Vendor interface: F-016's overlay on the Dataverse Web API slice, called by the connector (CR-F016-09)." },
  { path: "specs/022-issues-positions-and-message/contracts/record-store-f022.openapi.yaml", reason: "Vendor interface: F-022's overlay on the Dataverse Web API slice (the three position actions), called by the connector and copied by the records mock." },
  { path: "specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml", reason: "Vendor interface: the Microsoft Graph slice that the document store connector calls." },
  { path: "specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml", reason: "Vendor interface: the Copilot Studio conversation slice that the assistant connector calls; the assistant mock copies it." },
  { path: "specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml", reason: "Mock contract: stands in for the audit and labels service." },
  { path: "specs/008-audit-labels-security-monitoring/contracts/privileged-access-mock.openapi.yaml", reason: "Mock contract: stands in for the privileged access tool." },
  { path: "specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml", reason: "Mock contract: stands in for the security monitoring service." },
  { path: "specs/008-audit-labels-security-monitoring/contracts/seedless-mock-runs.openapi.yaml", reason: "Mock contract: the run control of the seedless mocks." },
  { path: "specs/009-joiners-movers-and-leavers/contracts/identity-mock-directory-changes.openapi.yaml", reason: "Mock contract: F-009's additions to the identity mock, which stands in for Microsoft Entra ID." },
  { path: "specs/012-background-service-and-scheduled/contracts/power-automate-flows.openapi.yaml", reason: "Vendor interface: the Power Automate flows that the CON-09 connector calls." },
  { path: "specs/017-outlook-mail-and-calendar/contracts/outlook-mail-graph.openapi.yaml", reason: "Vendor interface: the Microsoft Graph mail slice that the mail connector calls." },
  { path: "specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml", reason: "Vendor interface: the Microsoft Graph calendar slice that the calendar connector calls." },
  { path: "specs/050-design-system-and-modern/contracts/trust-facts.openapi.yaml", reason: "Definition file: the TrustFacts schema and the view=card parameter that F-013's and F-014's own contracts reference (CR-F050-02, CR-F050-03). The two register paths it shows are served from register-bff.openapi.yaml." },
  { path: "specs/027-dashboards-and-role-based/contracts/reports-powerbi.openapi.yaml", reason: "Vendor interface: the Power BI REST slice that the reports connector calls; the reports mock copies it." },
  { path: "specs/041-saas-product-connector/contracts/saas-product.openapi.yaml", reason: "Vendor interface: the generic SaaS product slice that the CON-23 connector calls; the SaaS mock copies it." },
  { path: "specs/043-scenario-engine-and-simulation/contracts/direct-call-proxy.openapi.yaml", reason: "Simulation part: the direct-call proxy used in simulated mode only, not a hub door." },
  { path: "specs/043-scenario-engine-and-simulation/contracts/mock-control-extensions.openapi.yaml", reason: "Mock contract: F-043's extensions to the mock control interface." },
  { path: "specs/043-scenario-engine-and-simulation/contracts/scenario-engine.openapi.yaml", reason: "Simulation part: the scenario engine that plays test scenarios, not a hub door." },
  // F-037 (CR-F037-04): the two public-source mocks stand in for SYS-013 and SYS-023.
  { path: "specs/037-public-feeds-and-consultation/contracts/public-feeds-mock.openapi.yaml", reason: "Mock contract: stands in for the public feeds source (SYS-013); the CON-15 connector calls it." },
  { path: "specs/037-public-feeds-and-consultation/contracts/consultation-portal-mock.openapi.yaml", reason: "Mock contract: stands in for the consultation portal (SYS-023); the CON-16 connector calls it." },
  { path: "specs/032-notifications/contracts/teams-activity-graph.openapi.yaml", reason: "Vendor interface: the one Microsoft Graph operation (sendActivityNotification) that the Teams connector (CON-04) calls; the Teams mock copies it." },
  { path: "specs/040-azure-integration-services-connector/contracts/azure-integration-services.openapi.yaml", reason: "Vendor interface: the Service Bus runtime REST and Logic Apps request trigger slice that the CON-22 connector calls; the messaging mock copies it." },
  // F-042 (T002): the three target contracts are the other systems' interfaces, which the CON-24, CON-25 and CON-26 connectors call.
  { path: "specs/042-data-warehouse-database-and/contracts/data-warehouse.openapi.yaml", reason: "Vendor interface: the data warehouse load slice that the CON-24 connector calls; the warehouse mock copies it." },
  { path: "specs/042-data-warehouse-database-and/contracts/reference-database.openapi.yaml", reason: "Vendor interface: the reference database read slice that the CON-25 connector calls; the database mock copies it." },
  { path: "specs/042-data-warehouse-database-and/contracts/reporting-tool.openapi.yaml", reason: "Vendor interface: the reporting tool push slice that the CON-26 connector calls; the reporting mock copies it." },
  // F-039 T001: the two vendor slices that CON-19 and CON-21 call.
  { path: "specs/039-dynamics-365-power-apps/contracts/dynamics-365-webapi.openapi.yaml", reason: "Vendor interface: the Dataverse Web API slice for Dynamics 365 accounts and contacts that the CON-19 connector calls; the Dynamics 365 mock copies it." },
  { path: "specs/039-dynamics-365-power-apps/contracts/power-pages-submissions.openapi.yaml", reason: "Vendor interface: the Power Pages submissions slice that the CON-21 connector calls; the portal site mock copies it." },
];
