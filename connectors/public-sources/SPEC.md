# Public sources connectors (CON-15 and CON-16)

The specifications of these connectors are in the feature folder, not here, so there is one copy:

- CON-15, public directory and policy feeds (SYS-013): `specs/037-public-feeds-and-consultation/connector-specifications/CON-15.md`
- CON-16, consultation portal (SYS-023): `specs/037-public-feeds-and-consultation/connector-specifications/CON-16.md`

The ports, the order of refusals and the limits are in `specs/037-public-feeds-and-consultation/contracts/public-sources-ports.md`
and `limits.ts`. Both connectors only read. Mode, approved sources, addresses and processing location are settings
(`infra/profiles/proposed/public-sources.simulation.json`), and `index.ts` is the only file that reads the mode.
Simulated mode only: `live` and `sandbox` are refused with `connector_disabled`.
