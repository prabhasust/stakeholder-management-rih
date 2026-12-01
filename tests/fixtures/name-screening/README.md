# Name-screening fixtures (F-048)

Every name is invented. No entry is a real office-holder, and no entry is meant to stand for one.

Fictional organisation: Hallowmere Invented Advisory Panel (test only)

- `test-office-holder-list.csv` is the committed test list. Its first line is the marker the generator checks. Every entry names the one fictional organisation above and no other. It is never an organisation of the pack and never Evoenergy.
- `screening-probes.json` holds the first candidates for a few people, written to force each rejection case in every build (ADR-F048-04).
- `short-forms.json` holds common short forms of given names (partial form 4). `honorifics.json` holds the titles dropped before comparing.

The files hold static content written by the build-time coding agent. They are listed in the writing audit as pending review, and a person reviews that every name here is invented (NV-02).
