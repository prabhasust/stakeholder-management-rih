# Mock Framework

The shared mock framework is test-only code. It loads the mock-control
OpenAPI contract, keeps state in memory per run, loads synthetic seeds and
provides fixed persona credentials, payload-free status and the five fault modes.

The framework does not deploy to a client and accepts no real credential or
real business data. Start the local suite with `npm run start:local`.
