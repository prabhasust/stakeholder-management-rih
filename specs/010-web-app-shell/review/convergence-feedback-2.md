# convergence gate feedback #2

Convergence feedback 2 (product owner, also tech lead under WVR-001). Not approved: T064 and T069 are open, and the coordinator's runs of them fail. Everything else is green (Observed by the coordinator: type-check, lint, build, 3,345 unit and integration tests, 197 end-to-end tests, residency, Graph scopes and traceability all pass).

1. The coordinator ran the four SRIH_PROFILE commands from implementation-notes.md. The logs are in specs/010-web-app-shell/review/coordinator-profile-runs/.
   - second-brand passes (5 of 5).
   - web-mode-sandbox, web-mode-missing and web-mode-unrecognised each fail 36 of 41. Every failure is in expectSignedInAs (tests/e2e/support.ts:44/71): neither the privacy notice nor hub-content ever appears.
   Find the cause, write it in implementation-notes.md, and fix the right side:
   (a) If the web app wrongly refuses or breaks the mock sign-in when the web mode is not simulated, fix the app, test first.
   (b) If a non-simulated web mode correctly cannot sign in against the mocks (fail closed), then the tests must not require sign-in in those modes. Check the marker on every page reachable without signing in (the sign-in page, the sign-in message and the hub-unavailable page) and state it in T064 and T107. Do not weaken the simulated-mode tests.
2. Make these runs possible without setting an environment variable on the command line, which your policy refuses. Add npm scripts (for example test:e2e:mode-sandbox, test:e2e:mode-missing, test:e2e:mode-unrecognised and test:e2e:second-brand) that set SRIH_PROFILE themselves. Run them, and tick T064 and T069 only when they pass.
3. No commits (the coordinator commits). Re-run every check and refresh the G6 pack.
