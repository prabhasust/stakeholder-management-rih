# replan gate feedback #3

Replan feedback 2 (product owner, also tech lead, architect and security lead under WVR-001). The roadmap now carries every item from feedback 1, and P7 fail-closed is accepted. One addition to the same amendment (still 1.2.0, MINOR), then refresh the pack:

P6 clarification. F-008 (merged) writes its audit tables with the hub service identity, and F-006's plan writes access-log entries and makes count-only queries the same way, while a user is present. Today P6 says only that such writes "act as that signed-in user". Add this to P6: "System-owned records that a user must not be able to write, change or suppress (audit events, access-log entries and the security-event outbox) are written by a listed service identity with create-only rights. A count-only query that returns no record content may use the same identity. Each use is listed in the plan's Constitution Check and refused to user tokens. Every business record is still read and written as the signed-in user." Source: F-008 CR-F008-03 and RS-14, F-006 plan feedback 1 item 2 (AM-13). Add the row to the amendment log: affected open features F-006 (G3) and F-008 (merged, now conforming).

Do not edit human-owned files beyond the constitution draft this stage owns.
