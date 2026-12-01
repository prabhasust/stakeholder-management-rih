# Quickstart

## Prerequisites

- F-001 repository foundation is complete.
- No Microsoft tenant, API key or internet connection is required for the simulated suite.

## Start mocks

1. Run `npm run start:local`.
2. Confirm the loopback mock-control service reports ready.
3. Confirm readiness within five minutes.
4. Confirm an unavailable mock or contract mismatch makes the overall startup unsuccessful.
5. Use only loopback access; no tenant or internet connection is required.

## Validate connector behavior

1. Run unit tests for success and every shared error category.
2. Run retry, timeout and circuit-breaker tests.
3. Confirm request identifiers appear in diagnostics but payloads and credentials do not.
4. Confirm live selection is refused outside a client environment.

## Validate mock isolation

1. Create two mock runs.
2. Change state and fault mode in one run.
3. Reset only that run.
4. Confirm the second run is unchanged.

## Validate faults

- Down: mock unavailable.
- Slow: 10-second reply delay.
- Throttled: HTTP 429 and retry guidance.
- Bad data: malformed reply.
- Duplicate: same item twice and receiving flow handles one delivery.

## Validate credentials and data

1. Use a fixed synthetic persona mock token and confirm its synthetic scope.
2. Use a real-looking system credential and confirm refusal.
3. Confirm logs contain field names and classifications, not values or payloads.
4. Confirm no mock package or mock import is present in a product build.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-002 spec | Draft, 2026-12-01 | `ea12fb441820` |
| Connector framework standard | v2.7.0 | `9ec22835bc2e` |
