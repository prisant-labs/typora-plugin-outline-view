# Decision Log

This file records decisions already made so future coding sessions do not repeatedly reopen settled questions without new evidence.

## D001: Use Typora Community Plugin

**Decision:** Build this as a native Community Plugin.

**Why:** Community Plugin supports macOS and provides a modular marketplace architecture plus workspace views and right dock.

**Rejected alternative:** Depend on obgnail-on-Mac for the permanent solution.

---

## D002: Repository name is `typora-plugin-outline-view`

**Decision:** The project is not named `right-outline`.

**Why:** Right-side placement solves the first use case, but placement should not define the product identity.

---

## D003: One plugin equals one coherent user capability

**Decision:** Outline View remains focused on document outline/navigation.

Separate ideas such as Starred/Pinned files should become separate plugins.

**Why:** This aligns with the Community Plugin ecosystem and avoids recreating a monolithic obgnail-style suite.

---

## D004: Right dock is the initial/default placement

**Decision:** V1 should ship with the right dock as the validated placement.

**Why:** It solves the original Files + Outline problem and is directly supported by Community Plugin 2.10.x.

**Important:** architecture should isolate placement logic so more placements can be added later.

---

## D005: Do not move Typora's native `#outline-content`

**Decision:** Render an independent outline.

**Why:** Moving the native element risks conflicts with Typora's left-sidebar lifecycle and makes placement fragile.

---

## D006: Use Typora DOM headings for V1

**Decision:** Parse H1-H6 from the active editor DOM.

**Why:** It is simple, cross-platform, and avoids deeper private document-model APIs.

---

## D007: Avoid structural document editing in V1

**Decision:** No drag-to-reorder heading sections.

**Why:** obgnail implements this using deep Typora internals such as block maps and content reloads, which increases fragility.

---

## D008: Use obgnail as UX reference, not runtime dependency

**Decision:** Study useful `right_outline` behavior but implement natively for Community Plugin.

---

## D009: Build from smallest validated slice

**Decision:** First prove right dock + headings + navigation + refresh before implementing settings and advanced behavior.

---

## D010: No generic document navigator in V1

**Decision:** Tables, images, links, code blocks, and math are deferred.

**Why:** First establish a strong, focused Outline View. Broader navigation can be evaluated later.

---

## D011 (editor events): Use exported MarkdownEditor events for the first slice

**Decision:** Refresh on `app.features.markdownEditor` `load` and `edit` events,
plus `app.workspace` `file:open`.

**Why:** Core 2.10.21 already owns the editor observer and exposes lifecycle-safe
events. A plugin-owned `MutationObserver` is unnecessary unless hands-on testing
finds missed heading changes.

---

## D012 (view identity): Detect existing leaves by `viewType`

**Decision:** Duplicate-view protection compares
`leaf.viewType === 'prisant-labs.outline-view'`.

**Why:** `leaf.type` identifies the generic workspace node as `leaf`; it is not
the registered custom view type.

---

## D013 (initial navigation): Navigate with live heading elements

**Decision:** Each parsed heading retains its live `HTMLElement`. Navigation
uses `scrollIntoView()` and then returns focus to `#write`.

**Why:** This avoids slug generation and private document-model APIs. The view
reparses after edits and file changes, so references are refreshed.

**0.3.2 macOS revision:** Navigation no longer uses smooth
`scrollIntoView()`. On macOS, the focus call that followed it cancelled the
scroll, so outline clicks stopped moving the document. Navigation now resolves
a detached element by `cid`. It focuses `#write` first, and only when focus is
outside the editor. It then sets the editor scroll container's `scrollTop` so
that the heading's top meets the viewport top. The scroll is instant, cannot be
interrupted, and leaves host ancestors unscrolled. Navigation still does not
move the caret. Placing the caret in the heading, as Typora's native outline
does, would be a separate product decision. With heading source display on, it
would also expand every heading the user navigates to. See
[RESEARCH-NOTES.md](RESEARCH-NOTES.md#heading-source-display-and-macos-navigation).

---

## D014 (release boundary): Build toward, then tag, `0.1.0`

**Decision:** Development remains on `0.0.x`. Tag `0.1.0` only after the full V1
scope and release checklist pass.

**Why:** A Git tag should identify a releasable artifact, not the start of
implementation.

---

## D015 (0.2.0 range): One shared two-endpoint selector

**Decision:** Replace maximum-only filtering with start/end controls, allowing
equal endpoints and clamping at the opposite endpoint. Use drag, click-to-arm,
and separately focusable keyboard handles. At equality, drag direction selects
which endpoint moves. Per-document ranges remain session-only; saved defaults
are separate. Three display styles share the same behavior.

**Why:** Direct manipulation stays predictable without automatic endpoint
alternation or hidden range crossing rules.

## D016 (0.2.0 appearance): Per-rank styles with live preview

**Decision:** Use 50-250% size in 5% steps, independent on/off
emphasis, normal/uppercase/small-caps, and theme/custom native color input.
Use the same outline renderer and range component in settings. Keep Markdown
unchanged and retain a separate theme-derived active-heading cue.

**Why:** Users can judge changes immediately; normalized defaults preserve old
settings, theme color inheritance, and a visible navigation cue.

**0.2.1 revision:** User feedback replaces the original tri-state emphasis with
selected/unselected toggles. Legacy null (Theme) values normalize to false;
explicit true/false values remain unchanged. Resets turn emphasis off. Theme
color and the active-heading cue remain independent of these toggles.

**Active-cue revision:** The current heading must also honor those choices.
After testing Soft fill, the user approved Fill + outline for stronger visibility.
Fill only the current row, including its disclosure control, with
`--active-file-bg-color`, then `--item-hover-bg-color`, then a neutral translucent
fallback. Add a one-pixel inset shadow using `--active-file-border-color`, then
`--text-color`, then `currentColor`. Match the direct active label so ancestors
and descendants are not highlighted. Do not override text styles or change
padding, borders, or wrapping. Keep `aria-current` and the separate keyboard
focus cue on the focused control. This replaces the caret-like marker and does
not introduce a multi-style setting.

## D017 (0.2.0 release boundary): Tag separately from marketplace publication

**Decision:** The user authorized completion, testing, integration, and the
`0.2.0` tag. A tag identifies the verified code/package. Public release and
marketplace submission remain subject to native platform smoke checks and
repository publication approval. See [0.2.0 release notes](release/0.2.0.md).

**Why:** Automated/browser component tests do not prove native macOS integration,
and a Git tag alone is not a marketplace listing.

## D018 (settings reference): Generate the prototype from production

**Decision:** Keep `docs/prototype/settings.html` as a tracked offline artifact
generated from production settings/outline components and pinned core CSS. CI
compares deterministic regeneration and fails if the reference is stale. Adapt
only the host services and synthetic document/theme environment; never copy the
product settings markup into a second implementation.

**Why:** Design review should reflect the code being shipped. A fabricated CSS
token in the earlier browser harness masked missing native control borders.
Browser checks complement, but do not replace, native platform/theme validation.

## D019 (settings navigation): Keep section navigation inside the plugin tab

**Decision:** Use sticky section links with keyboard focus and current-section
feedback. The live preview stays beside controls at wide widths and above them
as a compact sticky card at narrow widths. Restore bounded select-label columns
and inherit supported core border/theme colors with fallbacks. Use the binary
emphasis semantics in D016 (per-rank styles), with inverse selected contrast.
The wide Live outline view is 390px, with a single metadata/sample-control row
and no guidance paragraph. Measure its actual top and visible scrollport bottom,
reserving a bottom gutter instead of assuming the sticky offset is its position.

**Why:** This keeps the preview accessible without adding another settings
sidebar column or changing host-owned navigation internals.

## D020 (dock containment): Follow only inside the outline viewport

**Decision:** Explicitly constrain the independent view to the host leaf width.
Auto-follow changes only its content viewport's vertical scroll position, never
using ancestor-scrolling `scrollIntoView` for outline items. Document navigation
still uses the live editor heading as described in D013 (initial navigation).

**Why:** Long no-wrap headings must ellipsize without expanding or horizontally
shifting the dock, its toolbar, or its balanced padding.

**Host-boundary revision:** Core 2.10.21 side-dock tabs do not inherit the flex
sizing provided to ordinary workspace split children. Constrain the direct
side-dock tab group containing `.outline-view` with flex growth, zero basis,
zero minimum width, and a 100% maximum. Scope the CSS using `:has`, so other dock
groups and main panes are unaffected and removing our view removes the match.
Do not set the host dock's width, mutate its private state, or relocate its DOM.

## D021 (wrap shortcut and samples): Share state and sample content

**Decision:** Put a two-icon current-state wrap shortcut immediately before the
settings gear. It changes the existing persisted `wrapHeadingLabels` preference;
settings and dock remain synchronized. Keep both icons visually neutral instead
of adding a second selected/unselected visual state.

The built-in preview and prototype hierarchy share the full 57-heading sample
matching `test/vault/heading-level-sample.md`. Literal `h1.`-`h6.` prefixes are
part of these synthetic labels only.

**Why:** Wrap mode is useful while reading, and a realistic long outline makes
padding, truncation, and heading styling easier to evaluate without a real file.

## D022 (active viewport): Measure tracking from the scroll viewport

**Decision:** Compare heading rectangles with the nearest actual scroll
container's viewport top plus the existing offset, not with `#write`'s top.
Use the same scroll container for end-of-document detection; root scrolling
uses viewport zero. Ignore ordinary overflowing wrappers without scrollable
CSS. Continue using the exported editor scroll event and existing cleanup.

**Why:** `#write` and its headings move together during scroll. Using its top as
the threshold can keep the first heading active forever. Tests must move the
editor rectangle as well as its headings to reproduce this native geometry.

## D023 (outline appearance): Compose optional structural aids

**Decision:** Keep the existing triangle, guides off, alternating row colors off, no section
separation, and no path aids as defaults. Offer triangle, bullet, line arrow,
folder, and no-icon disclosures while retaining the same accessible collapse
button. Add independently configurable bottom-complete vertical guides,
visible-order alternating row colors, root spacing/dividers, active-path emphasis, a
clickable current-path bar, and focus-current-branch projection.

Guide and alternating row A/B colors each use Theme, Plugin default, or Custom.
Custom values use native HTML color inputs, separate light/dark swatches, an
optional shared swatch, and opacity. Determine the active custom pair from the
computed outline surface, and refresh after standard document/theme stylesheet
mutations; do not bind to an undocumented Typora theme flag. Selected, hovered,
and keyboard-focused rows remain visually dominant over alternating row or path styling.

The settings preview and offline artifact use the production renderer,
projection helpers, current-path component, and appearance resolver.

Dependent guide, alternating row color, and selector settings are hidden and
indented beneath their enable option. Disabling a feature retains its choices.
Color-source selects use Theme / Plugin default / Custom; custom swatches and
opacity live below the select, outside its horizontal control container.
"Use light color in both themes" replaces the ambiguous shared-color label and
preserves the dark swatch when that choice is temporarily hidden.

**Why:** The aids improve scanning and location awareness at narrow dock widths
without changing Markdown or forcing a noisier default. Shared production
components keep design review aligned with shipped behavior.

## D024 (settings masthead): Keep plugin identity and release metadata compact

**Decision:** Place a compact Outline View masthead above the sticky settings
navigation. Order the metadata as author, installed manifest version, latest
published GitHub release version, release publication date, GitHub link, and
the smaller Local folder button. Put the same middle-dot separator between
GitHub and Local folder, grouped with the button so it cannot wrap alone.
Open the installed plugin directory through the public app file-opening API.
Release lookup is asynchronous, may fail
without blocking settings, and must not update a hidden or reopened tab from
an old request. The offline prototype simulates release and folder services.

**Why:** Plugin provenance and update context belong near the top of settings,
without a description or secondary links taking space from controls. The
manifest and latest published release have distinct meanings; an offline state
must not imply an update is available.

**Native host boundary:** Use a `div` for the masthead container rather than a
`header` element. Typora's window stylesheet globally positions `header` at
the top of the app window; inside Settings that pulls the masthead out of the
modal. Keep the `h2` heading for structure, and regression-test with the host
rule applied.

**Scroll boundary revision:** The masthead and section navigation share one
sticky group inside the host settings scrollport. Section jumps reserve the
group's measured height; the narrow live preview also reserves space beneath
it. A Chromium layout test runs against the production-generated settings
prototype in CI, while native Typora remains the final integration check.

**Update check revision (D025):** The GitHub release lookup now only displays
information. It still fills the latest published release version and its
publication date, but it no longer decides whether an update is available.
"Update available" and the update pill come only from Community Plugin Core's
Plugin Marketplace data, because that is what Core's update installs. The
lookup runs only while "Check for updates automatically" is on, and only after
the stored setting has been read, so a user who turned the check off never
causes the request. With the check off, the masthead shows its offline values
and the status "Not checked". When GitHub names a newer release that the
Marketplace does not offer yet, the status reads "Newer release" instead of
"Update available", because the Marketplace can lag a release by up to a day.
Turning the check off also discards any lookup still in flight.

---

## D025 (update pill): Offer Core's Marketplace update inside the plugin

**Decision:** When Community Plugin Core's Plugin Marketplace names a newer
Outline View, the outline toolbar shows an "Update" pill between the spacer and
the wrap button, and the settings masthead shows an "Update to <version>" pill
beside the installed version. Either pill opens a confirmation built on Core's
`Modal`, and **Update** calls Core's `updatePlugin` once. A settings section
named "Updates" holds "Check for updates automatically", on by default. The
port follows the Favorites plugin's reviewed implementation (Favorites pull
request #9, commit `728e8fe`). Its five porting decisions are settled as the
porting guide recommended:

- **OV-D1 (masthead GitHub check):** keep D024's release metadata for display,
  gated by the off switch. See the D024 revision above.
- **OV-D2 (storage):** keep the setting and the last completed check in
  IndexedDB, in the database `prisant-labs.outline-view`, object store `state`,
  key `updates`. One read-modify-write transaction per change keeps windows
  from overwriting each other, and the 24-hour limit is shared by every window
  and vault. The record never enters `PluginSettings`, so an older Outline View
  reads its settings unchanged.
- **OV-D3 (off switch):** with the check off, Outline View never asks Core to
  load anything on its own, and it never makes the GitHub release lookup. A
  pill can still appear from data Core already holds in memory, for example
  after the user opens Core's Installed Plugins tab. A click on **Update** may
  reload Core's lists once, because the user asked for the update.
- **OV-D4 (when the check runs):** from `OutlineView.onOpen()`, from the
  settings `onshow()`, and from the settings visibility observer. The notifier
  runs at most one check at a time and at most one completed check per day
  across windows, so extra triggers cost nothing.
- **OV-D5 (contrast):** a selected or call-to-action element never has lower
  text contrast than its neighbors on Typora's default theme. Pills use the
  theme's text color; the accent colors only the border, the arrow, and a 14%
  tint. The masthead's "Update available" status follows the same rule.

**Why:** Core already installs updates from its Marketplace, but only when the
user opens Core's Installed Plugins tab, so a user can run an outdated version
without knowing a fix exists. The check asks Core to download only the Marketplace's public lists, and only once
a day; Outline View sends nothing about the user. Reading Core's in-memory
`newestVersion` instead of calling `getPluginNewestVersion()` avoids Core's
GitHub REST fallback. An update reloads Core's lists only when Core's copy is
missing or older than the pill's version, because a failed reload deletes the
data the update needs.

**Undocumented API boundary:** `app.plugins.marketplace` and
`app.plugins.updatePlugin` are typed by Core 2.10.21 but are not documented
plugin APIs. The notifier checks each method at runtime and shows nothing when
one is missing. The Core behavior the design relies on is recorded in
[RESEARCH-NOTES.md](RESEARCH-NOTES.md#plugin-marketplace-and-updates).

## D027 (settings storage): Keep settings in IndexedDB, one record per config folder

D026 (settings file format) is recorded on the branch of pull request #41
(settings import and export), which has not merged yet. This decision takes the
next number so the two do not collide.

**Decision:** Outline View saves its settings in its own IndexedDB database,
`prisant-labs.outline-view`, object store `state`, the same database and store
that hold the update record (D025, OV-D2). Each Community Plugin Core config
folder has its own record, under the key `settings:` followed by Core's
`app.config.configDir` path. Core still reads the settings file at startup, but
Outline View never writes it again in normal use.

- **How the file write stops:** `OutlinePluginSettings` extends Core's
  `PluginSettings` and overrides its public `save()` method. Core's `Settings`
  constructor saves after every change by calling `this.save()`, so the
  override receives each change. The view, the settings tab and Core's
  `registerSettings` keep using the same object and the same `get`, `set` and
  `onChange` calls. A separate settings facade was rejected because Core's
  `registerSettings` and `Plugin.settings` are typed for `PluginSettings`, and
  every caller would need a cast.
- **Migration:** at startup, `start()` reads the record for the current config
  folder. When there is none, it copies the values Core read from the settings
  file into IndexedDB once, creating the record even when it is empty. When
  there is one, its values replace the file's values. A change made while the
  read is pending is kept and stored.
- **Defaults stay out of the record.** Only values that differ from the
  default are copied, and a setting missing from the record is never written
  at its default. Core's file worked the same way, so a later change to a
  default still reaches people who never changed that setting.
- **Writes:** every `set` in the same task becomes one read-modify-write
  transaction that merges only the changed keys, so two windows that change
  different settings keep both changes.
- **Per-folder scope:** Core keeps separate settings for a folder that has its
  own `.typora` folder, and reloads every plugin when the config folder
  switches. Keying the record by config folder keeps separate settings per
  folder. The maintainer chose this over one global record on 2026-12-03.
  Three differences from the file remain:
  - The settings no longer travel with the folder. A `.typora` folder that is
    synced or copied to another computer carries only the frozen file.
  - The key is the folder's path, so a moved or renamed folder starts again
    from its frozen file.
  - When Core creates a folder's `.typora` folder, it copies the global config
    folder into it. The copy holds the frozen global file, so the new folder's
    record starts from the global settings as they were before this release,
    not from the current ones.
- **Unload:** `dispose()` writes a change still waiting for its batch, then
  ignores a record that arrives later, so nothing reopens the closed
  connection.
- **Fallback:** when IndexedDB cannot be opened or read, Outline View keeps the
  values from the settings file and saves changes to the file, as before. On
  macOS that brings the confirmation dialogs back, which is the old behavior.
  A failed write is logged and retried with the next change.
- **Startup:** `autoOpen` waits for the IndexedDB read, for at most one second,
  because after the first change the file's value can be out of date.

**Why:** Typora 1.14.16 and later on macOS asks the user to confirm every shell
command, with no option to remember the answer. Core 2.10.21 writes a file on
macOS through a shell command, and it saves Outline View's settings file one
second after every change. Each change in the settings tab therefore showed a
dialog, and a color drag could show several. IndexedDB lives inside Typora's
web view and never runs a shell command. Core 2.10.96 and later can avoid the
shell through the optional Homebrew helper `typora-helper`, but a user without
the helper still sees the dialogs.

**Downgrade:** Outline View 0.4.1 and earlier read only the settings file,
which stops receiving changes after this release. A user who downgrades gets
the settings they had when they first ran this version. Outline View does not
write the file again on close, because on macOS that would cost one dialog per
settings session.

**Undocumented API boundary:** the override relies on Core's `Settings`
calling `this.save()` from its change listener, and on `app.config.configDir`.
Both are in Core 2.10.21's typings, but neither behavior is documented. If a
later Core stops calling `save()` through `this`, settings would again be
written to the file. They would still work, but the macOS dialogs would come
back. The Core behavior is recorded in
[RESEARCH-NOTES.md](RESEARCH-NOTES.md#core-settings-persistence).
