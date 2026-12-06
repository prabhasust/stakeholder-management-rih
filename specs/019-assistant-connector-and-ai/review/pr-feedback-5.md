# pr gate feedback #5

Code gate decision 5 for F-019 (coordinator agent under DLG-001, 6 Dec 2026). Your sandbox could not run the child Vitest commands, so the coordinator ran them. **Both causes are now known. Neither is a hang or a leak.** Use `npm test -- <file>` and `npm run ...` for your own runs; both are allowed.

Observed by the coordinator on sdd/F-019 (58dc364 plus §13), with each child run started exactly as its wrapper starts it. The full output is in `review/child-access-offline.log` and `review/child-records-offline.log`:
1. **access-offline:** the child **passes** (68 files, 780 tests, exit 0, 187 s) but writes **1,129,945 bytes**. The wrapper's `spawnSync` keeps Node's default 1 MiB `maxBuffer`, so Node stops the child at 1 MiB, which gives status 143. The growth comes from the assistant door now in `access-probe-register`: 616 assistant-connector lines, plus more sign-in lines.
2. **records-offline:** the child **passes** (176 files, 1,567 tests, exit 0) but takes **620 s**, over the wrapper's 600 s limit. F-019 added `tests/**/assistant-*.test.ts` and `tests/unit/f019-*.test.ts` to `vitest.offline.config.ts`.

Decided:
1. **access-offline:** give its `spawnSync` the same `maxBuffer: 256 * 1024 * 1024` that `records-offline.test.ts` already uses, with the same comment explaining why. This is the capture buffer, not a check. Every assertion stays.
2. **records-offline:** do not raise its 600 s limit. Move F-019's suites into their own offline wrapper, as `outlook-offline` does for F-017:
   - `vitest.assistant-offline.config.ts`: the same outbound-network blocker, including `tests/**/assistant-*.test.ts` and `tests/unit/f019-*.test.ts`.
   - `tests/integration/assistant-offline.test.ts`: a refusal case (a fixture call to 192.0.2.1 fails and names the host) and a grant case (the suites pass and none tried to leave this computer), with `maxBuffer` as above.
   - Remove those two globs from `vitest.offline.config.ts`. Every F-019 suite still runs offline, in its own wrapper. List the move in implementation-notes and in the traceability row for T-OFF-01 / NFR-INT-09.
3. Test-first: write the new wrapper's refusal case, see it fail before the config exists, then add the config.
4. Delete `review/child-access-offline.log` and `review/child-records-offline.log` when you are done (one of them is 6 MB). Do not commit them. Quote the counts and sizes above in §13 instead.
5. Update §13: replace the "machine load" paragraph with these two causes (Observed by the coordinator), and add where the "308 reached" report came from, or say it cannot be told because probe reports share one folder.
6. Re-run, and record each result: the three offline wrappers alone, the full `npm test`, build, lint, type-check, residency and graph scopes. All must pass. Refresh the G5 pack, and list the stale G3 and G4 files for re-approval.

Then stop at the pr gate.
