// The app client mock's machine-readable description (SIM-MCK-02, SIM-MCK-17; mock-specifications/app-client-mock.md).
// It is a caller, not a service: it has nothing to take down, slow or throttle (A-03).

export interface AppClientMockDescription {
  mockVersion: string;
  copies: string;
  rules: Array<{ id: string; summary: string }>;
  leftOut: string[];
}

export function describeAppClientMock(): AppClientMockDescription {
  return {
    mockVersion: "app-client-mock 1.0.0",
    copies: "A Power Platform custom connector calling an HTTPS JSON API with OAuth 2.0 delegated user tokens, against f039-bff.openapi.yaml (callAppAction) [Confirm]",
    rules: [
      { id: "APC-01", summary: "Each call is made as its named user with a Power App token (clientApp power-app) from the identity mock." },
      { id: "APC-02", summary: "The 20 scripted calls of sys-024 run against the BFF's app-action door when asked." },
      { id: "APC-03", summary: "Each reply's status and the field names and classes received are kept; never a value or a token." },
      { id: "APC-04", summary: "Bad data sends one malformed call (an unknown parameter); duplicate sends one call twice." },
    ],
    leftOut: [
      "Down, slow and throttled modes: a caller has no service to slow down (A-03)",
      "The custom connector's real token flow and the real azp value (ADR-F039-03; T-SBX-03)",
      "Power Platform outbound addresses and DLP policy",
      "Any app screen",
    ],
  };
}
