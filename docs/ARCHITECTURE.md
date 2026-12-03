# Architecture

## Objective

Build Outline View as an independent Community Plugin workspace view with low coupling to Typora internals.

## High-level design

```text
┌───────────────────────────────┐
│ Typora active Markdown editor │
│            #write             │
└──────────────┬────────────────┘
               │ parse / observe
               ▼
┌───────────────────────────────┐
│ OutlineModel                  │
│ Heading[]                     │
└──────────────┬────────────────┘
               │ state
               ▼
┌───────────────────────────────┐
│ OutlineController / Sync      │
│ active heading                │
│ collapse state                │
└──────────────┬────────────────┘
               │ render
               ▼
┌───────────────────────────────┐
│ OutlineView                   │
│ extends WorkspaceView         │
└──────────────┬────────────────┘
               │ mount
               ▼
┌───────────────────────────────┐
│ Placement Adapter             │
│ RightDockPlacement (V1)       │
└───────────────────────────────┘
```

## Core Community Plugin APIs

Develop against exported APIs from:

```ts
@typora-community-plugin/core
```

Expected relevant exports:

```ts
Plugin
WorkspaceView
WorkspaceLeaf
html
```

Expected application APIs:

```ts
app.viewManager.registerView(...)
app.workspace
app.workspace.rightSplit
app.commands.run(...)
app.workspace.on(...)
```

## Verified right-dock pattern

Community Plugin core has a typed command:

```text
core.workspace.right-split:ensure-leaf
```

The core's own side-dock test uses a pattern equivalent to:

```ts
viewManager.registerView(
  MyView.type,
  leaf => new MyView(leaf),
)

commands.run(
  'core.workspace.right-split:ensure-leaf',
  [`typ://${MyView.type}/Outline`],
)
```

The right dock also exposes:

```ts
app.workspace.rightSplit.expand()
app.workspace.rightSplit.collapse()
app.workspace.rightSplit.toggle()
```

## View identity

Recommended view type:

```ts
prisant-labs.outline-view
```

Recommended URI:

```text
typ://prisant-labs.outline-view/Outline
```

## Data model

Suggested type:

```ts
type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

interface OutlineHeading {
  id: string
  cid?: string
  level: HeadingLevel
  text: string
  element: HTMLElement
  children?: OutlineHeading[]
}
```

Do not make DOM elements serializable state.

If a tree representation is useful, separate:

- flat source-order headings
- nested presentation tree

## Heading source

V1 should parse the active editor DOM.

Extract readable heading text after excluding Typora's editor metadata
(`.md-meta`, `.md-meta-none`, `.md-content`, `.md-blockmeta`) from a detached
clone. Preserve the original heading element for navigation and leave literal
punctuation intact. See `RESEARCH-NOTES.md` for the DOM assumption and
validation boundary.

When Typora's "Display source for simple blocks (including headings, etc.) on
focus" preference is on, the focused heading is not an `h1`-`h6` element. Typora
replaces it with `<p mdlike="h1">`...`<p mdlike="h6">` carrying the same `cid`,
and restores a new heading element when the caret leaves. The parser accepts
both forms, so the heading keeps its row, key, collapse state, and active state.

Initial selector:

```css
#write > h1,
#write > h2,
#write > h3,
#write > h4,
#write > h5,
#write > h6
```

During implementation, verify whether headings may be nested differently under any supported Typora modes/themes.

Use:

```ts
element.getAttribute('cid')
```

when available.

Generate a stable fallback ID only if necessary.

## Why not reuse `#outline-content`

Community Plugin's built-in Outline does:

```ts
document.getElementById('outline-content')
```

and switches Typora's native library view.

Do not move that DOM node.

Risks of moving it:

- Typora expects it to remain inside native sidebar structure
- native sidebar state may hide/show or reparent it
- Community Plugin's built-in outline and this plugin could conflict
- placement becomes coupled to Typora internal DOM ownership

Re-rendering a lightweight outline is safer.

## Tree construction

Input:

```text
H1 A
H2 B
H3 C
H2 D
H1 E
```

Output:

```text
A
├── B
│   └── C
└── D

E
```

Skipped levels should be handled gracefully:

```text
H1 A
H3 C
```

should not create synthetic visible headings. Attach `C` to the nearest preceding lower-level ancestor.

## Update strategy

### File changes

Listen to:

```ts
app.workspace.on('file:open', ...)
```

Then refresh after Typora's document DOM is ready.

### Heading edits

Prefer Community Plugin editor/editing events if reliable for the target core version.

A `MutationObserver` on `#write` is an acceptable V1 fallback.

Observe:

- `childList`
- `subtree`
- `characterData`

Debounce refresh.

### Scroll synchronization

Avoid rebuilding on scroll.

Maintain the current heading element list and determine active heading using:

```ts
element.getBoundingClientRect().top
```

or an `IntersectionObserver` if it behaves reliably inside Typora's scroll container.

Start with the simpler implementation and profile before optimizing.

## State

### Plugin settings

Persist through Community Plugin settings APIs.

### Collapse state

Possible keying strategies:

1. by `cid`
2. by document path + `cid`
3. session-only

Recommended V1:

- maintain collapse state for the active document during the session
- optionally persist later only after behavior is stable

Do not overbuild per-document metadata initially.

## Placement abstraction

The product is named Outline View rather than Right Outline.

Avoid embedding right-dock calls inside the outline rendering logic.

Preferred separation:

```ts
interface OutlinePlacement {
  open(): void
  close(): void
  toggle(): void
  isOpen(): boolean
}
```

V1 implementation:

```ts
RightDockPlacement
```

Future adapters may include:

```text
WorkspaceTabPlacement
FloatingPlacement
```

Do not implement them until validated.

## Suggested source layout

```text
src/
├── main.ts
├── manifest.json
├── style.scss
├── outline/
│   ├── parser.ts
│   ├── tree.ts
│   ├── state.ts
│   └── sync.ts
├── views/
│   └── outline-view.ts
├── placement/
│   └── right-dock.ts
└── settings/
    ├── settings.ts
    └── settings-tab.ts
```

For the first spike, fewer files are acceptable. Refactor only when responsibilities become clear.

## Lifecycle requirements

On unload/close:

- disconnect MutationObserver
- remove DOM event listeners
- cancel timers
- cancel requestAnimationFrame work
- release workspace/event registrations
- avoid leaving orphan right-dock views

## Styling

Use Typora/Community CSS variables where possible rather than hard-coded colors.

The view should look native in:

- light themes
- dark themes
- different Typora themes

Avoid theme-specific assumptions.

## Risk areas

### Typora DOM selectors

Risk: moderate.

Mitigation:

- centralize selectors
- add test documents
- fail gracefully when `#write` is unavailable

### Active-heading synchronization

Risk: low-medium.

Mitigation:

- keep implementation simple
- make follow mode optional
- test long documents

### Source mode

Risk: medium.

Define expected behavior:

- outline may continue showing last parsed headings
- or show a disabled state

Do not manipulate source mode in V1 unless necessary.

### Community Plugin API churn

Risk: moderate because rightSplit is relatively new.

Mitigation:

- pin/test supported core versions
- use exported API surface only
- document minimum version

## Explicitly rejected architecture

Do not:

```text
copy obgnail right_outline wholesale
```

Do not:

```text
run obgnail + Community Plugin just for outline
```

Do not:

```text
move Typora's native #outline-content
```

Use obgnail as UX/behavior reference only.

## 0.2.0 shared presentation components

- `outline/range-selector.ts` owns the two-endpoint DOM control. Pointer capture,
  keyboard handling, range clamping, and display settings are shared by workspace
  and preview. File switches and unload release active gestures.
- `outline/appearance.ts` applies normalized per-rank styles. Row-local percent
  sizing cannot compound into child lists. A separate theme-derived active row fill and outline
  leaves the configured weight, color, and other styles unchanged.
- `settings/preview.ts` reads `#write` or detached sample headings and calls the
  same parser/tree/renderer as the workspace. Preview clicks never navigate or
  mutate the editor. Preview range changes do not change saved defaults.
- `settings/settings-tab.ts` persists through the plugin's settings object,
  which saves to IndexedDB (see Settings storage below). The tab
  owns/disposes its subscriptions, debounce task, preview, and ResizeObserver.
  Preview sizing uses actual card/scrollport geometry, respects clipping ancestors,
  and reserves a bottom gutter; scroll/resize listeners and queued frames are disposed.
- `selector.scss` and `settings.scss` hold scoped presentation. Both outlines use
  `.8125rem` as the theme-scaled base, avoiding the settings modal's different
  inherited size. The selector uses active-file accent/fill or neutral colors.
- The view root explicitly fits the host flex leaf. Active-heading following
  adjusts only `.outline-view__content.scrollTop`, avoiding ancestor or horizontal
  scrolling when labels are truncated. Oversized rows spanning the viewport do
  not oscillate between top and bottom alignment.
- Active selection measures the heading against the stationary editor scroll
  viewport, not the moving `#write` rectangle. The same scroll-container lookup
  drives end-of-document detection, with viewport zero for root scrolling.
- Core 2.10.21's side-dock tab group also needs a scoped flex/min-width constraint;
  see D020 (dock containment) in `DECISIONS.md`. CSS matches only direct dock tabs
  containing our view and automatically stops matching when that view is removed.
- The wrap toolbar button and settings checkbox use the same persisted setting.
  `settings/sample-headings.ts` supplies the complete prefixed hierarchy to both
  the preview and prototype; a test compares it with the manual Markdown fixture.

Core 2.10.21 calls `SettingTab.onhide` when switching tabs but not when simply
closing the settings modal. The tab observes its own layout visibility and
skips hidden rendering; reopening refreshes without requiring a fresh `onshow`.
No private Modal access or additional editor observer is needed.

`integration/icons.ts` creates font-independent SVG icons. Existing dock toggle
tooltip/icon changes are reversible and do not replace the framework's action.
If that framework element is absent, integration is a no-op; F1 Toggle remains.

## Update check

[D025 (update pill)](DECISIONS.md#d025-update-pill-offer-cores-marketplace-update-inside-the-plugin)
records the decisions. Outline View never downloads or installs anything itself.
It reads Community Plugin Core's Plugin Marketplace data and calls Core's own
update. The modules in `src/update/` have no Typora DOM dependencies:

- `update-check.ts` holds `UpdateNotifier`. It asks Core to reload its Marketplace
  lists at most once a day across windows, retries a failed check after an hour,
  and runs one check at a time. It computes the newer version from Core's memory
  and the last completed check. `load()` reads the stored setting without asking
  Core to check; callers that make requests wait for it, because until then the
  setting is only its default. `update()` calls Core's `updatePlugin`, which
  unloads Outline View before downloading, so a promise that settles means Core
  did not update.
- `update-store.ts` keeps the setting and the last completed check in Outline
  View's own IndexedDB database, never in `PluginSettings`, so every window
  shares one record. Each change is one read-modify-write transaction.
- `update-confirmation.ts` builds the confirmation body, and `update-dialog.ts`
  shows it in Core's `Modal`, removes it on close, and returns focus to the pill.

`main.ts` creates one notifier and one store per plugin load. It passes the same
adapter to the settings tab and to each `OutlineView`, and it closes the dialog,
disposes the notifier, and closes the database on unload. `OutlineView.onOpen()`
adds the toolbar pill and asks for a check. The settings tab adds the masthead
pill, the Updates section, and a check on each show and each reopen. The
masthead's GitHub release lookup waits for `load()` and runs only while the check
is on. Core's REST lookup fills only Current and Last updated; the Marketplace
decides whether an update is available.

## Settings storage

[D027 (settings storage)](DECISIONS.md#d027-settings-storage-keep-settings-in-indexeddb-one-record-per-config-folder)
records the decision. On macOS, writing Core's settings file runs a shell
command, and Typora asks the user to confirm each one, so Outline View keeps its
settings in IndexedDB instead:

- `storage/state-database.ts` holds one cached connection to Outline View's
  database, `prisant-labs.outline-view`, with the object store `state`. The
  settings store and the update store both use it.
- `settings/settings-store.ts` keeps one record per Core config folder, under
  `settings:<config folder>`. `read()` resolves to nothing when no record exists
  and rejects when IndexedDB cannot be used. `merge()` is one read-modify-write
  transaction.
- `settings/outline-settings.ts` holds `OutlinePluginSettings`, a subclass of
  Core's `PluginSettings` whose `save()` writes the changed keys to the settings
  store instead of the file. `start()` reads the record once: it applies a
  stored record, copies the file's non-default values in when there is none,
  and falls back to the file when IndexedDB cannot be read. `dispose()` writes
  a pending change and stops all later work.

`main.ts` passes `app.config.configDir` as the record's scope, calls `start()`,
and waits for it, for at most one second, before it checks `autoOpen`. On
unload it clears that timer, calls `dispose()`, lets queued writes finish, and
closes the connection. The view and the settings tab use the same object as before.
