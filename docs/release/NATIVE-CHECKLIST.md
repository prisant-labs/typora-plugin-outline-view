# Native release validation

Record the exact commit, ZIP SHA-256, plugin/Typora/core versions, OS, theme, and
result for each run. Keep detailed evidence in ignored `_local/`; publish only
sanitized results. Never count browser or CI runs as native Typora testing.

## 0.4.2 publication before native testing - 2026-12-03

The maintainer explicitly authorized publication of 0.4.2 before native testing
of this build ("Merge it now", then "ship it", 2026-12-03). No native result for
0.4.2 is recorded here, and none is inferred. The fix for the macOS settings
dialogs, [D027 (settings storage)](../DECISIONS.md#d027-settings-storage-keep-settings-in-indexeddb-one-record-per-config-folder),
is verified only by unit tests with a simulated IndexedDB and by reading Core's
source.

- `plugin.zip`: 34,222 bytes; SHA-256
  `2cb20651532e0a689ca6bac86fd359a0a17e347fb5ad7899823a99d73501c351`.
- **Restart risk:** the file fallback covers storage that cannot be opened or
  read, not storage that opens but forgets. Maintainer report, macOS, before
  this build: data that a plugin stored in IndexedDB has survived a Typora
  restart. That report is not a result for 0.4.2's settings; step (c) below
  checks them.
- The Update pill native steps from the 0.4.0 entry also remain pending.
- To confirm: run [Settings storage (D027)](../TEST-PLAN.md#settings-storage-d027)
  on macOS with Typora 1.14.16 or later, Core 2.10.97, and `typora-helper` not
  installed. (a) After an upgrade from 0.4.1, the previous settings carried over.
  (b) Changing a heading size, a checkbox, and a color shows no dialog.
  (c) After a restart, the changes persisted, with no flash of the old values.
- On Windows, run steps 1 and 3 of the same section to confirm the migration
  and that nothing else changed.

## 0.4.1 publication before native testing - 2026-10-29

The maintainer explicitly authorized publication of 0.4.1 before native testing
of this build. No native result for 0.4.1 is recorded here, and none is inferred.

- `plugin.zip`: 32,840 bytes; SHA-256
  `d410e43d2db51843b73aac9a2981f79ab9cfbb72edbc37a4c561692d443186a4`.
- **Gate waived:** the maintainer chose to publish without first running the
  Update pill native steps that the 0.4.0 entry below names as a gate. 0.4.1 is
  the first release that 0.4.0 users receive through the pill. The pill steps
  remain pending, and Installed Plugins remains the fallback update path.
- Maintainer report, Windows, before this build: the dock toggle beside the
  word count works, and the dock's left edge showed a thick dark line. Core
  2.10.70, Typora theme `github.css`, Windows in dark mode. This report
  describes 0.4.0 and is the basis for the fix, not a result for 0.4.1.
- Maintainer report, macOS, before this build: the dock toggle was missing, and
  no status bar was visible. Core places the toggle in the status bar. Whether
  the Mac's status bar was hidden is not yet confirmed.
- To confirm 0.4.1: the dock's left edge shows one 1px line, in light and dark
  OS modes.
- See [0.4.1 release notes](0.4.1.md) for scope and compatibility.

## 0.4.0 publication before native testing - 2026-10-02

The maintainer explicitly authorized publication of 0.4.0 before native testing
of this build. No native result for 0.4.0 is recorded here, and none is inferred.

- `plugin.zip`: 32,833 bytes; SHA-256
  `bba683fda01a411b62b1d71e066fdf38f8d5097682d7b45b8e6bfce0750b1be3`.
- Native confirmation on macOS and Windows is pending. 0.4.0 contains 0.3.2's
  navigation and heading-source fixes, so one run can confirm both releases.
  The cases are in the Navigation, Heading source display, and Update pill
  sections of the [test plan](../TEST-PLAN.md).
- **Gate for the next release:** run the Update pill native steps first. The
  next release is the first that users receive through the pill.
- See [0.4.0 release notes](0.4.0.md) for scope and compatibility.

## 0.3.2 publication before native testing - 2026-09-30

The maintainer explicitly authorized publication of 0.3.2 before native testing
of this build. No native result for 0.3.2 is recorded here, and none is inferred.

- `plugin.zip`: 27,408 bytes; SHA-256
  `2f828492af862575cb522e70615dd0900f07cafaa90e8d9ccc1ea2a9840ce44c`.
- Native confirmation on macOS and Windows is pending. The cases to run are in
  the Navigation and Heading source display sections of the
  [test plan](../TEST-PLAN.md).
- See [0.3.2 release notes](0.3.2.md) for scope and compatibility.

## 0.3.1 macOS failure diagnosis - 2026-09-30

The maintainer ran a read-only console diagnostic in Typora on macOS with the
installed 0.3.1 plugin. This is failure evidence for 0.3.1, not validation of
any later build. The macOS, Typora, and Community Plugin versions were not
captured; the WebKit user-agent string does not identify them.

- Outline clicks: the target heading element was connected, and
  `scrollIntoView({ behavior: 'smooth', block: 'start' })` was called. The editor
  scroll container, Typora's `<content>`, kept `scrollTop` 0 at 0, 150, 600, and
  1500 ms, with 14,563 px of scroll range.
- Heading source display: entering a heading replaced its `h1`/`h2` element with
  `<p mdlike="h1">`/`<p mdlike="h2">` carrying the same `cid`. The editor's
  top-level heading count dropped by one, and the outline lost that row.
- The failing headings were plain text. Detailed output, which contains private
  document content, stays under ignored `_local/`.

## 0.3.1 maintainer signoff - 2026-09-23

The maintainer confirmed native testing on macOS and Windows and explicitly
authorized publication after the final candidate and its checksum were presented.
This records the maintainer's overall signoff, not an agent-executed native run
or independently observed per-case results. Exact OS/Typora/core versions, themes,
and checksums of the installed copies were not separately supplied.

- Platforms covered by the signoff: Windows and macOS.
- Preserved candidate source: `eff3860835a9cc16e33a3ee475e503362e13643d`.
- Publication uses the same candidate ZIP, with release-documentation changes only.
- `plugin.zip`: 27,317 bytes; SHA-256
  `07bae5905548194d08a9a1440cdd64ea9ddf54c7aeedef105846920c2bf2f457`.
- The two earlier candidate reports below are historical; this signoff clears the
  native publication gate for 0.3.1 without inventing individual checklist results.
- See [0.3.1 release notes](0.3.1.md) for scope and compatibility.

## 0.3.1 Windows candidate issue - 2026-09-23

The maintainer's native Typora screenshot showed the new settings masthead at
the app-window top behind the Settings modal, while the rest of the tab stayed
inside the modal. The tested ZIP checksum and Typora version were not supplied;
this is a failure report, not release signoff. Typora's installed `window.css`
globally fixes `header` elements to the app-window top. The masthead used that
element, which explains the screenshot and was missed by the offline prototype.
A candidate fix changes only the masthead container to a `div` and has an
automated regression test using the host rule. Native retest on Windows and
macOS was required at this stage; the final signoff is recorded above.
The corrective `0.3.1` candidate archive produced for retest has SHA-256
`76988a6abeaa21557f2b1215ef1e3041ed9bb1ac0deb3008779200d4d842911b`;
this identifies the automated-check candidate, not a native validation result.

## 0.3.1 Windows section-navigation issue - 2026-09-23

The maintainer reported that the corrected masthead appears in the Settings
modal but disappears after clicking a section tab. The supplied screenshots do
not identify the exact installed ZIP checksum. The section links scroll the
host settings pane while only the navigation bar was sticky, so the masthead
could leave the visible scrollport. A browser layout regression now exercises
those links at wide and narrow widths in CI. Native Windows and macOS retesting
was required at this stage; the final signoff is recorded above.

## 0.3.0 development candidate signoff - 2026-09-21

The maintainer reported that the appearance options and heading-label fix looked
good in both macOS and Windows, then authorized release documentation and PR
merge. This records the maintainer's overall report, not independently observed
per-case results or authorization to publish a release.

- Tested development candidate: appearance options plus Markdown heading-label fix.
- Candidate manifest version: 0.2.1, before the 0.3.0 release-preparation bump.
- Candidate ZIP SHA-256: `48e512a991312b011b7b1156e7668b7d874da88db8ed9df826f222bb4d8b0af7`.
- Platforms: Windows and macOS. Exact OS/Typora/core versions and themes were not supplied.
- The candidate was built from uncommitted development changes; no immutable
  release commit was associated with that ZIP. Do not transfer its checksum or
  native report to a later package as if they were the same artifact.
- See [0.3.0 release notes](0.3.0.md) for scope and publication status.

The maintainer separately authorized tagging and publishing 0.3.0 on 2026-09-21.
Release preparation and the automated hover/auto-scroll fixes do not change the
identity of the earlier native-tested ZIP; the published asset carries its own
checksum. No new native test observations are inferred from publication approval.

## 0.2.1 maintainer signoff - 2026-09-18

After the initial public GitHub release, the maintainer confirmed validation
complete for the released 0.2.1 archive, clearing the Windows/macOS native gate
for marketplace submission. This records maintainer-reported completion, not
an agent-executed native test run or independently reproduced certification.

- Release: [0.2.1](https://github.com/prisant-labs/typora-plugin-outline-view/releases/tag/0.2.1).
- Release commit: `1ea35e425e9168d9eb6e12c9ebde2ce837f7c55d`.
- `plugin.zip` SHA-256: `7d1b46076f6695d76adb4a851d04c73c76fcc061544da2890d5e6cb13ac5fe95`.
- Platforms covered by the signoff: Windows and macOS.
- Detailed OS/Typora/core versions, themes, and per-case observations were not
  supplied with this confirmation. No such details are inferred from earlier runs.
- The declared Typora 1.4.0 minimum remains independently uncertified. Linux is
  not advertised. The published tag and archive have not been changed.

## Published 0.2.1 platform record

| Platform | Current 0.2.1 native gate |
| --- | --- |
| Windows | Complete - maintainer confirmation for the released archive |
| macOS | Complete - maintainer confirmation for the released archive |
| Linux | Not advertised; native testing required before adding to the manifest |

## Windows smoke evidence - 2026-09-16

These historical results describe only the preserved archive identified below,
not the final released ZIP. The final archive's maintainer signoff is recorded
above; the earlier checksum's observations are not transferred to it.

- Candidate commit: `1dc902225efde14948c5402a779ad506a0c7298e`.
- Archive SHA-256: `8d88b738cb6d5e99c5b44db998d79d8597687f3bcbfa760e400092974aa2252d`.
- Environment: Windows build 26220, Typora 1.14.10, Community Plugin 2.10.21,
  GitHub theme, Outline View 0.2.1. Upgraded the installed 0.2.0 copy after backup.
- Passed: command-palette toggle; independent outline alongside Files; heading
  navigation; dragging both endpoints to H2-H4; switching between two documents
  and restoring the first document's temporary range after refresh.
- Passed: visible settings icon; nearby dropdown controls; contained current-document
  preview; sticky section navigation; bordered style dropdowns; filled Bold On state;
  custom swatch visibility; native color picker live update and Escape cancellation;
  H1 reset returning to Theme and hiding the swatch; sample preview switch.
- The synthetic 57-heading Markdown fixture remained byte-identical after the settings
  tests. Temporary H1 style changes were reset. No private document content was used.

This historical run was a focused smoke test, not full platform certification.

## Reusable regression checklist

The unchecked boxes below are a coverage template for future test runs, not open
0.2.1 gates. The maintainer's overall signoff above is not expanded into fabricated
per-case results. For future releases, record a per-platform run including fresh
installation, lifecycle stress, keyboard coverage, and additional themes.

### Installation and lifecycle

- [ ] Fresh installation from `plugin.zip`, without a dev override or duplicate copy.
- [ ] Upgrade from 0.2.0 preserves existing settings and defaults new settings safely.
- [ ] Restart Typora; saved settings persist and auto-open follows configuration.
- [ ] Disable/re-enable and repeatedly close/open the dock; no duplicate view or errors.
- [ ] Files remain visible alongside the independent outline.

### Editing and navigation

- [ ] Navigate headings; rename/add/delete/change levels and undo/redo.
- [ ] Switch files rapidly; no stale headings, ranges, or active drag remain.
- [ ] Empty, duplicate/skipped levels, long Unicode labels, and 500+ headings.
- [ ] Active following and branch collapse work without lag during scrolling/typing.
- [ ] Scroll a long document down and back up; the active fill/outline leaves the first
      H1, reveals collapsed ancestors, and reaches the final heading at bottom.
- [ ] Enter/exit source mode gracefully; rendered mode recovers.

### Settings and accessibility

- [ ] Wide/narrow settings: controls near labels, visible containers, sticky nav/preview.
- [ ] Wide Live outline view is 390px and fills the available height after modal
      resizing without clipping the bottom border/gutter. Use samples is beside
      the source, with no guidance paragraph; narrow preview stays compact.
- [ ] Long unwrapped labels ellipsize at narrow dock widths without shifting the
      toolbar, rail or padding. Repeat after toggling wrap, at 250%, and while following.
- [ ] No B/I/U corner badge or short selector-endpoint dash; binary On/Off and
      keyboard focus stay legible.
- [ ] Rail/Enclosure/Bracket, labels/dots, theme/grayscale, hidden selector.
- [ ] Drag/click/keyboard endpoints, H2-H4, equal endpoints, crossing clamps, Escape.
- [ ] All ranks: size limits, binary emphasis, case, custom colors, resets; old
      Theme emphasis migrates to Off while explicit On/Off values are retained.
- [ ] Theme hides color swatches; native picker opens and applies a custom color.
- [ ] Live/current-document and sample preview; no Markdown changes.
- [ ] Settings modal close/reopen, tab changes, plugin unload during pending work.
- [ ] Keyboard focus is visible; section navigation and controls remain reachable.
- [ ] Light, dark, and one third-party Typora theme; active cue remains clear.
- [ ] Active fill/outline uses theme background/border colors while preserving each heading's selected
      color, bold/italic/underline, size and case; keyboard focus remains visible.
- [ ] SVG settings/dock toggle icons appear, especially on macOS.

### Updates

The full procedure is in the [test plan](../TEST-PLAN.md#native-steps), under
"Update pill".

- [ ] With a build that claims an older version, both pills name the newest
      release; the toolbar pill drops the word "Update" at the default dock width.
- [ ] Cancel and Escape change nothing and return focus to the pill.
- [ ] **Update** from the toolbar pill and from the settings pill completes
      through Core; settings are kept.
- [ ] With the check off, no pill and Not checked until Core's plugin tabs open.
- [ ] A second window keeps working on the old version until it restarts.
- [ ] Both pills read clearly in light and dark themes.

Capture a native screenshot using only synthetic document content after passing.
Include Files + document + Outline View; hide personal paths, account details,
recent documents, and notifications. Strip image metadata before committing.
