# F-051 sandbox hand-off

For the person who runs sandbox mode (the UST test tenant or test store). The builder ran simulated mode only, with no
tenant. A mock applies a copy of the access rules: it is early warning, never proof.

| # | Run | Expect |
|---|---|---|
| 1 | The ring-fence access probe, including the door `register-counts` | No record outside the user's scope and clearance is counted |
| 2 | `GET /api/v1/register/summary/by-organisation-type` as two seeded users with different scopes | Each total equals what that user's stakeholder and organisation lists show |
| 3 | Read the access log after run 2 | The same entries as the list doors write for the same records |
| 4 | Make the access log unwritable, then run 2 | 503 `log_unavailable` and no number |
| 5 | The second-brand check with the sandbox profile's own brand | Contrast passes and the brand reaches the sidebar, buttons and tiles |

Record each result with the date and the person. Do not copy any record content into the evidence.
