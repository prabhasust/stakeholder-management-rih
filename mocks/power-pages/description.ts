// The portal site mock's machine-readable description (SIM-MCK-02, SIM-MCK-17; mock-specifications/portal-site-mock.md).

export interface PortalMockDescription {
  mockVersion: string;
  copies: string;
  rules: Array<{ id: string; summary: string }>;
  slowDelayMilliseconds: number;
  retryAfterSeconds: number;
  leftOut: string[];
}

export function describePortalMock(settings: { slowDelayMilliseconds: number; retryAfterSeconds: number }): PortalMockDescription {
  return {
    mockVersion: "portal-site-mock 1.0.0",
    copies: "Dataverse Web API v9.2, the table behind an existing Power Pages site, slice power-pages-submissions.openapi.yaml 1.0.0 [Confirm table and columns with the site owner]",
    rules: [
      { id: "PRT-01", summary: "Only the application token of CON-21's client for the portal audience; a user token, another client's token or no token is 401." },
      { id: "PRT-02", summary: "List and read only: any other method is 405 and any other entity set is 404, in the OData error format." },
      { id: "PRT-03", summary: "Oldest first by createdon then id, paged with @odata.nextLink; $filter is createdon ge <time> only." },
      { id: "PRT-04", summary: "Under the duplicate fault one submission appears on two pages." },
      { id: "PRT-05", summary: "Every call is kept as method, path, query, request id and header names; no token, reply, message or write." },
    ],
    ...settings,
    leftOut: [
      "The site's real table and column names (site owner; T-SBX-02)",
      "Table permissions, web roles and the portal's own /_api: not used by CON-21",
      "Custom security role behaviour: least privilege (T-SBX-02)",
      "Attachments (notes, files) on submissions: not read",
      "Real throttling",
    ],
  };
}
