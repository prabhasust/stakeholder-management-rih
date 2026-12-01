# convergence gate feedback #1

Remove T061: the 12 unrecorded processing locations are values in a human-owned register and depend on each backend's real environment, so they are outside F-003 and outside what an agent may edit. Change T057 to run check_residency.py without --strict, which reports region problems and lists unrecorded locations without failing on them, and record the 12 unrecorded catalogue entries in governance/open-items.md as an open item for the product owner. Keep T060 and T062. Change nothing else.
