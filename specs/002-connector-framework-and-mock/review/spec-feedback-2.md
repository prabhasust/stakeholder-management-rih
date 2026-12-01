# spec gate feedback #2

Restate the baseline fault definitions from SIM-MCK-05 in FR-009 and the edge cases: down; slow with a 10-second delay; throttled with an HTTP 429 reply and its retry time; bad data with a malformed reply; and duplicate with the same item sent twice. Add an acceptance scenario for each. For FR-002, name the catalogue or connector-specification field that supplies each retry limit, delay, timeout and circuit-breaker value, and require a test that the framework reads and applies it.
