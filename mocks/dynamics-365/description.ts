// The Dynamics 365 mock's machine-readable description (SIM-MCK-02, SIM-MCK-17; mock-specifications/dynamics-365-mock.md).

export interface DynamicsMockDescription {
  mockVersion: string;
  copies: string;
  rules: Array<{ id: string; summary: string }>;
  slowDelayMilliseconds: number;
  retryAfterSeconds: number;
  leftOut: string[];
}

export function describeDynamicsMock(settings: { slowDelayMilliseconds: number; retryAfterSeconds: number }): DynamicsMockDescription {
  return {
    mockVersion: "dynamics-365-mock 1.0.0",
    copies: "Dataverse Web API v9.2 for Dynamics 365 Customer Engagement apps, slice dynamics-365-webapi.openapi.yaml 1.0.0 [Confirm the version at the first sandbox run]",
    rules: [
      { id: "DYN-01", summary: "Only a user token signed by the identity mock's keys; no token, a foreign, real-looking or application token is 401." },
      { id: "DYN-02", summary: "A user sees only records whose permittedViewers hold them; a hidden record and a missing one are the same 404. No readable sensitivity means only the responsible person." },
      { id: "DYN-03", summary: "$select must be exactly the mapped columns; anything else is 400." },
      { id: "DYN-04", summary: "Server paging: Prefer odata.maxpagesize up to 100 and @odata.nextLink on the mock's own address." },
      { id: "DYN-05", summary: "Any other entity set is 404 and any method but GET is 405, in the OData error format." },
      { id: "DYN-06", summary: "Every call is kept: method, path, query, caller oid, x-ms-client-request-id and header names; never a token." },
    ],
    ...settings,
    leftOut: [
      "Security roles, business units, teams, sharing and field-level security: the real access decision (T-SBX-01, a person)",
      "$filter, $orderby, $expand, $count, FetchXML and change tracking: not used by CON-19",
      "The real service protection limits",
      "Create, update, delete and batch: not offered by CON-19",
      "The customised columns of a client's environment",
    ],
  };
}
