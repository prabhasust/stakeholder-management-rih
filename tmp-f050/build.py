import re, json

orig = open('tmp-f050/orig.md').read()
lines = orig.split('\n')

# ---------- parse old tasks ----------
raw, T = {}, {}
for ln in lines:
    m = re.match(r'- \[ \] (T\d{3}) (.*)$', ln)
    if not m:
        continue
    tid, rest = m.groups()
    raw[tid] = ln
    desc, paths, trace, test = rest.rsplit(' — ', 3)
    assert test.startswith('test: '), tid
    desc = re.sub(r'^(\[P\] )?(\[US\d+\] )?', '', desc)
    T[tid] = dict(desc=desc, paths=paths, trace=trace, test=test[6:])
assert len(T) == 68

# ---------- id map old -> new ----------
NEW = {}
def m(new, olds):
    for o in olds:
        NEW['T%03d' % o] = 'T%03d' % new
for new, olds in [
    (1, [1]), (2, [2]), (3, [3, 4]), (4, [5]), (5, [6]),
    (6, [7, 8]), (7, [9]), (8, [10, 11]), (9, [12]), (10, [13]),
    (11, [14]), (12, [15]),
    (13, [16, 17]), (14, [18]), (15, [19, 20]), (16, [21]),
    (17, [22, 23, 24]), (18, [25]), (19, [26]), (20, [27]), (21, [50]),
    (22, [28]), (23, [29]), (24, [30, 31]),
    (25, [32, 33]), (26, [34]), (27, [35]), (28, [36, 38]), (29, [37]), (30, [39]),
    (31, [51]), (32, [52, 53]),
    (33, [56, 57]), (34, [58]), (35, [59, 61]), (36, [60]),
    (37, [62, 63]), (38, [64, 65]), (39, [67]), (40, [66, 68]),
]:
    m(new, olds)
MOVED = ['T%03d' % i for i in list(range(40, 50)) + [54, 55]]
for mv in MOVED:
    assert mv not in NEW
assert set(NEW) | set(MOVED) == set(T), set(T) - set(NEW) - set(MOVED)

def mapids(s):
    return re.sub(r'\bT(\d{3})\b', lambda mo: NEW.get(mo.group(0), mo.group(0)), s)

# ---------- text edits (old id -> list of (old, new, moved_fragment?)) ----------
E = {
 'T003': [("it passes once the list is complete and the run writes every file.",
           "it passes once the list is complete and the run writes every file. The first failing run is recorded as \"0 files written, expected screens × 3\", not as the empty list.", False)],
 'T004': [("and 320 CSS pixels wide with no loss; it fails on",
           "and 320 CSS pixels wide with no loss, and the SIMULATED DATA tag is in view in each set, in each density, at 1200, 1000 and 375 CSS pixels and at 200% zoom while the mode is not live (FR-019, SIM-PRN-08); it fails on", False)],
 'T010': [("(after T013 for the second profile)", "(the second-profile run is repeated in T013 and T061)", False)],
 'T017': [("the preview card, the quick-view drawer and the style-guide route to",
           "the preview card and the style-guide route to", False)],
 'T018': [("is rendered inside the record header, a card, a feed item, a quick-view drawer and a preview card (5 surfaces compared);",
           "is rendered inside the record header, a people-grid card and a preview card (3 surfaces compared; F-051 adds the feed item and the quick-view drawer); a strip given the most restrictive sensitivity, or a record whose sensitivity cannot be read, shows the Ministerial – restricted badge and never \"General\" (constitution P7);", False)],
 'T019': [("(a test that compares a whole reply to a fixed object is changed to include `trust`, recorded as a locator change with the reason)",
           "(a test that compares a whole reply to a fixed object is changed to include `trust`, recorded in `implementation-notes.md` as a **CR-driven reply-shape change** (CR-F050-02 and CR-F050-03), a third class apart from locator changes and behaviour changes, with the reason)", False)],
 'T020': [("otherwise through the existing test hook that T017 extends). T017 passes.",
           "otherwise through the existing test hook that T017 extends). The probe registry is a test tool and not a D11 mock service, so this is not a mock change; `implementation-notes.md` says so. T017 passes.", False)],
 'T023': [("of the Ask pane frame, a drawer, the preview card, the feed expander and the skeleton are all 0 (the spec reaches the style guide for the ones with no merged screen; those assertions are skipped with a named reason until T053 and run there)",
           "of the preview card and the skeleton are all 0 (the spec reaches the style guide for these, which have no merged screen; those assertions are skipped with a named reason until T053 and run there; the Ask pane frame, drawer and feed expander are F-051's)", False)],
 'T024': [('"Noted", "Follow", "Show more", "Show less", "Show as table", "Roles seen"', '"Follow", "Roles seen"', False),
          ('wrong.", "On this page a move changes nothing in the hub.")', 'wrong.")', False),
          ("planted bad strings in a temporary file are found.",
           "planted bad strings in a temporary file are found. The words of the work-record and feed families, and the allow-list for the word \"rating\" on a risk (analysis C5), are F-051's.", False)],
 'T028': [("a table whose status cells are pills with colour, icon and word. All fail now.",
           "a table whose status cells are pills with colour, icon and word. Conversation list (FR-061): rows with an avatar, name, one-line preview and relative time in `<time datetime>` (the exact date \"27 Nov 2026\" and Canberra time on hover, on focus and in the accessible name), an unread mark that is an icon with the word \"Unread\" for a screen reader, and a preview of a hidden field showing nothing hidden. All fail now.", False)],
 'T031': [("T028's assistant and dashboard tests pass.",
           "Also build `apps/web/src/shared/components/ConversationList.tsx` (UI row of FR-061: its own small row, no dependency on the feed family, which F-051 may reuse). T028's assistant, dashboard and conversation list tests pass.", False)],
 'T053': [("sections Tokens, Primitives, Common patterns, People directory, Work record, Light social feed and Shell, controls",
           "sections Tokens, Primitives, Common patterns and People directory (F-051 adds the Work record, Light social feed and Shell sections when it builds them), controls", False),
          ("The answer key is never imported.",
           "The answer key is never imported. Before building, confirm whether `route-decision.ts` needs a change or only a new registered route; if a change is needed, list it with the reason in `implementation-notes.md` and cover it with F-010's route tests unchanged plus TS-15 (analysis C7).", False)],
 'T060': [("classify each line as locator change or other, and put the list in `implementation-notes.md`; any change that touches an assertion about behaviour (not a locator) is reported",
           "classify each line as a locator change, a CR-driven reply-shape change (CR-F050-02 and CR-F050-03) or other, and put the three lists apart in `implementation-notes.md`; any change that touches an assertion about behaviour (not a locator and not a CR-driven reply-shape change) is reported", False)],
 'T062': [("T-11 and T-12 (command-bar entries and board moves equal the answer key and the server decides again on each), ", "", True)],
 'T065': [("The notes list every plan document and other-feature file", "It also names `specs/050-design-system-and-modern/review/moved-to-F-051.md` as the list of work carried to F-051. The notes list every plan document and other-feature file", False)],
}
# field edits
FIELD = {
 'T062': dict(trace=("T-01 to T-16", "T-01 to T-10, T-13 to T-16"), test=("TS-05, TS-06, TS-14, TS-18, TS-22", "TS-05, TS-06, TS-22")),
 'T004': dict(trace=("FR-005, FR-009,", "FR-005, FR-009, FR-019,")),
 'T028': dict(trace=("FR-062, FR-063,", "FR-061, FR-062, FR-063,")),
}
ADD_PATHS = {'T028': ['`apps/web/src/shared/components/ConversationList.test.tsx`'],
             'T031': ['`apps/web/src/shared/components/ConversationList.tsx`']}

moved_fragments = []
for tid, edits in E.items():
    for old, new, moved in edits:
        assert old in T[tid]['desc'], (tid, old[:60])
        T[tid]['desc'] = T[tid]['desc'].replace(old, new)
        if moved:
            moved_fragments.append((tid, old))
# record the moved fragments for the three edits not flagged but that remove text
removed_text = {
 'T017': "the quick-view drawer (from the list of surfaces added to `tests/security/ring-fencing-surfaces.ts`, with its grant case and refusal case)",
 'T018': "the feed item and the quick-view drawer as surfaces that carry the same strip (the strip was compared on 5 surfaces: record header, card, feed item, quick-view drawer, preview card)",
 'T023': "the Ask pane frame, a drawer and the feed expander from the reduced-motion duration check",
 'T024': 'the quoted words "Noted", "Show more", "Show less", "Show as table" and "On this page a move changes nothing in the hub."',
 'T053': "the style-guide sections Work record, Light social feed and Shell",
}
for tid, edits in FIELD.items():
    for fld, (old, new) in edits.items():
        assert old in T[tid][fld], (tid, fld)
        T[tid][fld] = T[tid][fld].replace(old, new)
for tid, ps in ADD_PATHS.items():
    T[tid]['paths'] += ', ' + ', '.join(ps)

# T051 -> trimmed
t = T['T051']
d = t['desc']
a = d.index(" `tests/e2e/design-work-record.spec.ts` (TS-14)")
b = d.index(" `tests/e2e/style-guide-access.spec.ts` (TS-15)")
moved_fragments.append(('T051', d[a:b]))
d = d[:a] + d[b:]
assert "primitive, family pattern and each pattern of FR-053" in d
d = d.replace("primitive, family pattern and each pattern of FR-053", "primitive, people directory pattern and each pattern of FR-053")
d = d.replace("All fail now.", "All fail now. The page shows only what F-050 builds; F-051 adds its own sections and their specs.")
t['desc'] = d
t['paths'] = "`tests/e2e/style-guide.spec.ts`, `tests/e2e/style-guide-access.spec.ts`, `tests/unit/style-guide-build-state-scan.test.ts`"
t['trace'] = "FR-045, FR-052, FR-053 to FR-063, SC-012, T-07"
t['test'] = "TS-11, TS-15"

# T050 -> rewritten
T['T050'] = dict(
 desc=("Apply the common theme to the whole F-010 shell, every page and state, with no change to what is shown, to whom or when (FR-042; F-010 rules unchanged): `Header`, `Navigation`, `CommandPalette`, `BottomBar`, `MorePanel`, the sign-in pages, `PageArea`, `PageMessage` and the \"can't open\", \"can't find\", \"not ready yet\" and error pages, `HubUnavailable`, `PrivacyNotice`, `Footer`, `StatusStrip`, `SimulatedDataMarker` and the Teams theme path, with plain CSS and component tokens. The SIMULATED DATA tag stays in view in every set, density and width (the check is in T004's accessibility spec). The grouped and collapsible navigation, the Ctrl-K group names and the Ask pane frame are F-051's. F-010 suites pass with locator changes only; the token-use check shows 0 findings for `apps/web/src/features/shell`, `features/sign-in` and `shared/shell`."),
 paths="`apps/web/src/features/shell/components/*.tsx`, `apps/web/src/features/shell/components/pages/*`, `apps/web/src/features/sign-in/*`, `apps/web/src/shared/shell/*.tsx`, `apps/web/src/shared/SimulatedDataMarker.tsx`",
 trace="FR-019, FR-042, FR-043, SC-002, SC-007, SIM-PRN-08",
 test="F-010 suites unchanged (TS-17), T004 (marker and accessibility part, TS-10)")

# ---------- compose new tasks ----------
def uniq(seq):
    out = []
    for s in seq:
        if s not in out:
            out.append(s)
    return out

def compose(new, tags, olds, join_label="Also in this task:"):
    parts = [T[o] for o in olds]
    desc = (' **%s** ' % join_label).join(mapids(p['desc']) for p in parts)
    paths = []
    for p in parts:
        found = re.findall(r'`[^`]*`', p['paths'])
        paths += found if found else [p['paths']]
    paths = uniq(paths)
    trace = uniq([x.strip() for p in parts for x in mapids(p['trace']).split(', ')])
    test = uniq([mapids(p['test']) for p in parts])
    return "- [ ] T%03d %s%s — %s — %s — test: %s" % (
        new, tags, desc, ', '.join(paths), ', '.join(trace), '; '.join(test))

SPEC = {  # new: (tags, olds)
 1: ('', [1]), 2: ('', [2]), 3: ('[P] ', [3, 4]), 4: ('[P] ', [5]), 5: ('', [6]),
 6: ('[P] ', [7, 8]), 7: ('', [9]), 8: ('', [10, 11]), 9: ('', [12]), 10: ('', [13]),
 11: ('[P] [US9] ', [14]), 12: ('[US9] ', [15]),
 13: ('[P] [US2] ', [16, 17]), 14: ('[P] [US2] ', [18]), 15: ('[US2] ', [19, 20]), 16: ('[US2] ', [21]),
 17: ('[P] [US1] ', [22, 23, 24]), 18: ('[US1] ', [25]), 19: ('[US1] ', [26]), 20: ('[US1] ', [27]), 21: ('[US1] ', [50]),
 22: ('[P] [US10] ', [28]), 23: ('[US10] ', [29]), 24: ('[US10] ', [30, 31]),
 25: ('[P] [US3] ', [32, 33]), 26: ('[US3] ', [34]), 27: ('[US3] ', [35]), 28: ('[US3] ', [36, 38]),
 29: ('[US3] ', [37]), 30: ('[US3] ', [39]),
 31: ('[P] [US7] ', [51]), 32: ('[US7] ', [52, 53]),
 33: ('[US8] ', [56, 57]), 34: ('[US8] ', [58]), 35: ('[US8] ', [59, 61]), 36: ('[US8] ', [60]),
 37: ('', [62, 63]), 38: ('', [64, 65]), 39: ('', [67]), 40: ('', [66, 68]),
}
LABEL = {3: "Part B, the accessibility and brand-switch specs:", 6: "Part B, the profile-loader tests:",
         8: "Then, once the contrast report passes, the theme files:", 13: "Part B, the card-view tests:",
         15: "Then the card view:", 17: "Part B, the motion and density spec:", 24: "Then the assistant look, the dashboard style and the conversation list:",
         25: "Part B, the end-to-end spec:", 28: "Then the organisation tree:", 32: "Then the style guide itself:",
         33: "Then run it:", 35: "Then the accessibility and motion run:", 37: "Then the residency, graph-scope and access checks:",
         38: "Then the sandbox hand-off:", 40: "Then the final run of every check:"}
body = {}
for n, (tags, olds) in SPEC.items():
    body[n] = compose(n, tags, olds, LABEL.get(n, "Also in this task:"))
# T017 (old 022/023/024) three-way merge label
body[17] = compose(17, '[P] [US1] ', [22, 23, 24], "Also in this task:")

# test-first merges that need a first-failure statement
TASK_COUNT = len(body)
assert TASK_COUNT == 40

# ---------- coverage table ----------
cov_rows = []
in_cov = False
for ln in lines:
    if ln.startswith('## Coverage'):
        in_cov = True
        continue
    if in_cov and ln.startswith('## '):
        break
    if in_cov and re.match(r'\| (FR|NFR|SC)-', ln):
        cov_rows.append(ln)
assert len(cov_rows) > 40

def expand(s):
    def rng(mo):
        a, b = int(mo.group(1)), int(mo.group(2))
        return ', '.join('T%03d' % i for i in range(a, b + 1))
    return re.sub(r'T(\d{3}) to T(\d{3})', rng, s)

def maplist(s):
    ids = re.findall(r'T\d{3}', expand(s))
    out = []
    for i in ids:
        if i in NEW and NEW[i] not in out:
            out.append(NEW[i])
    return sorted(out)

CARRIED = "carried to F-051"
OVR = {
 'FR-019': ("T004 (marker in view)", "T021 (theme and marker; slim header and collapsible groups carried to F-051)"),
 'FR-049': (None, None),
 'FR-041': ("T037 (preview-card part); rest carried to F-051", "carried to F-051"),
 'FR-061': ("T022", "T024"),
}
cov_out = []
for ln in cov_rows:
    cells = [c.strip() for c in ln.strip().strip('|').split('|')]
    key, tt, bb = cells
    tl, bl = maplist(tt), maplist(bb)
    t_txt, b_txt = ', '.join(tl), ', '.join(bl)
    if key in OVR and OVR[key][0] is not None:
        t_txt, b_txt = OVR[key]
    elif key == 'FR-049':
        b_txt = b_txt + " (organisation chart and list view; board, matrix and Ask pane carried to F-051)"
    elif not tl and not bl:
        t_txt = b_txt = CARRIED
    elif key == 'SC-012':
        b_txt = b_txt + " (F-050's sections; F-051 adds its own)"
    cov_out.append("| %s | %s | %s |" % (key, t_txt, b_txt))

json.dump(dict(body=body, cov=cov_out, moved=moved_fragments, removed=removed_text, raw=raw, NEW=NEW),
          open('tmp-f050/out.json', 'w'), ensure_ascii=False)
print(len(body), len(cov_out), len(moved_fragments))
# residual references to moved ids
for n, b in body.items():
    for mv in MOVED:
        if re.search(r'\b%s\b' % mv, b):
            print('RESIDUAL', n, mv)
