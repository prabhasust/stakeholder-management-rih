# Mock Framework

The shared mock framework is test-only code. It loads the mock-control
OpenAPI contract, keeps state in memory per run, loads synthetic seeds and
provides fixed persona credentials, payload-free status and the five fault modes.

The framework does not deploy to a client and accepts no real credential or
real business data. Start the local suite with `npm run start:local`.

## Backend mocks (F-008)

| Mock | Stands in for | Specification | State |
|---|---|---|---|
| `sys-011-security-monitoring` | SYS-011 (CON-13) | [`sys-011-security-monitoring/SPEC.md`](sys-011-security-monitoring/SPEC.md) | Built; no seed |
| `sys-012-privileged-access` | SYS-012 (CON-14) | [`sys-012-privileged-access/SPEC.md`](sys-012-privileged-access/SPEC.md) | Built; no seed |
| `sys-010-audit-labels` | SYS-010 (CON-12) | not written yet | **Held**, not built (OD-2, OD-3) |

The two built mocks are mounted on the shared server through the backend router
(`mountSecurityMonitoringMock`, `mountPrivilegedAccessMock`) and are used by the
tests. `npm run start:local` does **not** yet mount them (task T099 is not done).
