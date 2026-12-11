// XW-06 for the workbooks mock: the same self-throttle as the Outlook mocks (30 requests per user per 1,000 ms; their
// Proposal P-05). One copy, so the value cannot drift.
export { SELF_THROTTLE, SelfThrottle } from "../outlook-mail/self-throttle";
