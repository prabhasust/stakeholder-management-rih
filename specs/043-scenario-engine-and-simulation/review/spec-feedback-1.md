# spec gate feedback #1

Decisions by the product owner, who also holds the security lead, compliance owner and tech lead roles under WVR-001. Record each in spec.md as a decision with owner and date, and remove every NEEDS CLARIFICATION marker.

Q1: option A. F-037 builds the portal mock. Q2: option A. Each mock's own feature adds its intake for engine events. Q3: option A. The direct-call list is a setting; an empty list fronts nothing else. Q4: option A. Q5: option A.

P-01: accepted, with one limit. The probe identity, the three probe users, their items and the sample scenario items are built by script from the existing cast and invented name list, with no agent-written prose. WVR-002 is not extended. Set the AI governance flag to match.

P-05: accepted. One sample scenario per event type plus probe and proxy scenarios. The IT scenario files belong to the features that own those behaviours and run together at F-036.

P-06: accepted. F-010 carries SIM-DIR-03 and SIM-DIR-05; the feature that adds each direct call carries SIM-DIR-04 and IT-45; F-036 runs them.

Two meanings of live: name two separate settings everywhere. Timing mode is live, fast or step. Environment mode is simulated, sandbox or live. The engine offers every timing mode and refuses any environment mode other than simulated.

Steps that are not one of the 12 event types (reply, accept, decline, reschedule, deciding an elevation request, clearing a fault): the 12 types of SIM 7.2 stay as the closed list. Express each of these as an action of an existing type or as a control step that is not an event, and say which. Do not add an event type.

Probe outcomes: refused means an explicit access refusal from the door. An error, a timeout, a fault in force or any other reply is not tested, which makes the result incomplete. A refused attempt with no matching access.denied event is a fail. The probe asks only for ring-fenced items outside the probe user's scope; state what it asks for at each door.

Canaries in reports: a report names the door and the canary's identifier, never the phrase. No restricted content is written to a report or a log.

S1 (restricted letters in government mail): noted. The catalogue owner confirms the SYS-002 and Teams entries before F-017 reaches G3. Keep it as an open item.

Review fixes, all to be applied as the independent review describes:
1. Apply every item under Worth fixing in reviews/spec-review.md. In particular: write the client's cyber team, not the name of any organisation; logs and reports that name invented people are general-personal; reports carry the simulated-data marker.
2. Regenerate the G2 pack and the requirements checklist so hashes, counts and questions match the current files.
