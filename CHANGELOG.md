# Changelog

## 0.4.2 - 2026-12-03

- Save settings in Outline View's own browser storage instead of Community
  Plugin Core's settings file. On macOS, Typora 1.14.16 and later asked "Allow
  Typora to run this shell command?" after every settings change, because Core
  writes that file through a shell command. Changing a setting now shows no
  dialog. Your current settings move over on the first start, and a folder with
  its own `.typora` folder still keeps its own settings. Those settings are now
  stored on this computer only, so they no longer travel with a synced or
  copied `.typora` folder.
- If Outline View cannot use its browser storage, it keeps working and saves to
  the settings file as before.
- Downgrading: Outline View 0.4.1 and earlier read only the settings file, which
  no longer receives changes. After a downgrade you get the settings you had
  when you first ran this version.

## 0.4.1 - 2026-10-29

- Draw a single 1px line on the left edge of the right dock. Community Plugin
  Core drew two adjacent borders there, one on the dock and one on its tab
  group, which read as a thick line. Core 2.10.70 colors both dark when the
  operating system is in dark mode, which made the double line most visible.

## 0.4.0 - 2026-10-02

- Show an update pill in the outline toolbar and beside the installed version
  in settings when Community Plugin Core's Plugin Marketplace offers a newer
  Outline View. The pill opens a confirmation, and **Update** hands the update
  to Core. Settings are kept. In a narrow dock, the pill shows only an arrow and
  the version.
- Add an **Updates** settings section with "Check for updates automatically",
  on by default. The check asks Core to refresh the Marketplace's public lists
  at most once a day, shared across Typora windows. Outline View sends nothing
  about you or your files.
- The settings masthead's GitHub release lookup now runs only while the check
  is on. "Update available" now comes from the Marketplace, which Core installs
  from. A newer GitHub release that the Marketplace has not picked up yet shows
  as "Newer release", and a turned-off check shows as "Not checked".
- Keep the "Update available" status at full text contrast in Typora's default
  theme; the accent color marks only its border and tint.
- Add a privacy section to the README, and an Updates scenario to the offline
  settings prototype.

## 0.3.2 - 2026-09-30

- Keep a heading's row while Typora shows that heading as source. This happens
  when Typora's "Display source for simple blocks (including headings, etc.) on
  focus" preference is on; previously the row disappeared until the caret left.
- Scroll the editor directly when navigating from the outline, instead of using
  a smooth scroll. On macOS, the smooth scroll was cancelled once the caret had
  been placed in the document, so outline clicks stopped moving the document.
- Navigation now jumps to the heading instantly on every platform, rather than
  gliding to it.
- Follow a heading that Typora has replaced, by its ID, when an outline row is
  clicked.

## 0.3.1 - 2026-09-23

- Add a compact Outline View settings masthead with author, installed version,
  latest published version and date, GitHub, and a Local folder shortcut.
- Show a clear update or unavailable state when the GitHub release lookup succeeds
  or fails, without delaying settings controls.
- Keep the masthead inside the native settings modal and visible while navigating
  settings sections, including narrow layouts.

## 0.3.0 - 2026-09-21

- Choose triangle, small bullet, line arrow, open/closed folder, or no collapse icon, with closer label spacing and the same accessible collapse target.
- Add optional vertical hierarchy guides with quiet/clear strength and lines extending to each branch container's bottom.
- Add alternating row colors across visible headings, with independent row A and row B colors.
- Choose Theme, Plugin default, or Custom for guides and row colors, including separate light/dark colors, a shared-color option, and opacity.
- Add section spacing/dividers, active-path emphasis, a clickable current-path bar, and focus-current-branch mode.
- Hide and indent dependent settings when their feature is disabled, preserving saved choices. Place custom color editors below their dropdowns.
- Include the new options in the live settings preview and generated offline prototype.
- Fix Markdown delimiters and source-only metadata leaking into heading labels while preserving literal punctuation and heading navigation.
- Preserve hover feedback over alternating row colors and auto-scroll immediately after revealing or focusing the active branch.
- Record maintainer-reported native validation on Windows and macOS for the tested development candidate.

## 0.2.1 - 2026-09-18

- Fix active-heading tracking against the stationary editor viewport instead of the scrolling document's top edge.
- Identify the active heading with a theme-derived row fill and fine outline without overriding its configured text color or font weight.
- Keep settings controls close to labels and the live preview in a bordered, theme-aware card.
- Add sticky settings section navigation and a compact sticky preview for narrow layouts.
- Simplify B/I/U to selected/unselected toggles without corner badges or a third state. Legacy Theme emphasis becomes Off; existing On/Off values are preserved.
- Restore dropdown borders and hide custom-color swatches in Theme mode.
- Widen the Live outline view by 50px, combine document information and Use samples in one row, and remove preview guidance text.
- Fit the live view within the visible settings viewport with bottom clearance; remove the selector's short endpoint dash.
- Constrain long unwrapped headings to the dock and keep active-heading following inside its vertical viewport, preserving toolbar and side padding.
- Stretch the containing side-dock tab group so both short and long outlines use the available width in either wrap mode.
- Add a current-state word-wrap icon beside a toothed settings gear; the toolbar and settings checkbox share one saved preference.
- Use the full 57-heading, h1.-h6.-prefixed sample hierarchy in settings and the standalone prototype.
- Add an offline, self-contained settings prototype generated from production components, with CI enforcement against stale output.
- Include MIT and third-party notices in release archives, validate archive contents and versions, and verify on Windows and Linux CI.
- Update affected build/test dependencies and add dependency-update automation and contribution/security guidance.

## 0.2.0 - 2026-09-16

- Choose both start and end heading levels with drag, click selection, or keyboard controls. Ranges are remembered per document during the session.
- Customize the selector: Rail, Enclosure, or Bracket; labels or dots; Theme or Grayscale; shown or hidden.
- Style H1-H6 independently: 50-250% size, bold/italic/underline, ALL CAPS / Small Caps, theme or custom color, and per-level/all-level reset.
- Preview appearance changes inside settings using the active document or sample headings.
- Render settings and existing dock-toggle icons as SVG, without requiring an icon font.
- Preserve active-heading emphasis with custom styling, and stop range gestures on file changes/unload.

## 0.1.0 baseline

- Independent synchronized right-dock outline, navigation, active-heading following, collapse state, and essential settings.
