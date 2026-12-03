import { PluginSettings, type App, type PluginManifest } from '@typora-community-plugin/core'

import {
  DEFAULT_OUTLINE_SETTINGS,
  normalizeOutlineSettings,
  readOutlineSettings,
  type OutlineSettings,
} from './model'

type SettingKey = keyof OutlineSettings
type RawSettings = Record<string, unknown>

/** The IndexedDB record, as `SettingsStore` provides it. Rejecting `read` means storage cannot be used. */
export interface SettingsPersistence {
  read(scope: string): Promise<RawSettings | undefined>
  merge(scope: string, patch: RawSettings): Promise<void>
}

const KEYS = Object.keys(DEFAULT_OUTLINE_SETTINGS) as SettingKey[]

/**
 * D027: Core's `PluginSettings`, with its file write replaced by an IndexedDB write.
 *
 * Core's `Settings` saves the settings file after every change by calling `this.save()`. On macOS each save
 * is a shell command, and Typora 1.14.16 and later asks the user to confirm every shell command. This class
 * overrides `save()`, so the view, the settings tab and Core keep using the same object while changes go to
 * IndexedDB, which never runs a shell command.
 *
 * Core still reads the settings file synchronously at startup, which never prompts. `start()` then reads the
 * IndexedDB record for this config folder: a stored record wins over the file, and when there is none, the
 * file's values are copied in once. When IndexedDB cannot be read, changes go to the settings file as before.
 */
export class OutlinePluginSettings extends PluginSettings<OutlineSettings> {
  /** Where `save()` sends changes. Undecided until `start()` has read the IndexedDB record. */
  private target: 'pending' | 'database' | 'file' = 'pending'
  private applying = false
  /** The JSON of each value this window last wrote to, or read from, the IndexedDB record. */
  private stored: Partial<Record<SettingKey, string>> = {}
  private writes: Promise<void> = Promise.resolve()
  private flushQueued = false
  private started?: Promise<void>
  private disposed = false

  constructor(
    app: App,
    manifest: PluginManifest,
    private readonly persistence: SettingsPersistence | undefined,
    private readonly scope: string,
  ) {
    super(app, manifest, { version: 1 })
  }

  /** Reads the IndexedDB record once. Never rejects. */
  start(): Promise<void> {
    if (!this.started) this.started = this.readRecord()
    return this.started
  }

  /**
   * Called on unload. Writes a change still waiting for its batch, then ignores everything after: a record
   * that arrives later is not applied, and nothing reopens the connection that unload closes.
   */
  dispose(): void {
    if (this.disposed) return
    if (this.target === 'database') this.flush()
    this.disposed = true
  }

  /** Resolves when every write queued so far has finished or failed. */
  whenSaved(): Promise<void> {
    return new Promise<void>(resolve => { setTimeout(resolve, 0) }).then(() => this.writes)
  }

  /** Called by Core's change listener after every `set`. */
  override save(): void {
    if (this.applying) return
    if (this.target === 'file') { super.save(); return }
    // While the record is loading, start() picks up the change when it finishes.
    if (this.target === 'database') this.queueFlush()
  }

  private async readRecord(): Promise<void> {
    const before = this.snapshot()
    let record: RawSettings | undefined
    try {
      if (!this.persistence) throw new Error('No settings store')
      record = await this.persistence.read(this.scope)
    } catch {
      if (this.disposed) return
      this.target = 'file'
      // A change made while the read was pending has not been saved anywhere yet.
      if (KEYS.some(key => this.snapshot()[key] !== before[key])) super.save()
      return
    }

    if (this.disposed) return
    const now = this.snapshot()
    const editedWhileLoading = new Set(KEYS.filter(key => now[key] !== before[key]))
    if (record) {
      const values = normalizeOutlineSettings({ ...readOutlineSettings(this), ...record })
      this.applying = true
      try {
        for (const key of KEYS) {
          if (!(key in record) || editedWhileLoading.has(key)) continue
          if (JSON.stringify(values[key]) !== now[key]) this.set(key, values[key])
        }
      } finally { this.applying = false }
      const applied = this.snapshot()
      for (const key of KEYS) if (key in record && !editedWhileLoading.has(key)) this.stored[key] = applied[key]
    }
    // A default stays out of the record, as it stayed out of Core's file, so a later default change still
    // reaches this user. Only values that differ from the default are copied from the file.
    const defaults = this.snapshot(normalizeOutlineSettings())
    for (const key of KEYS) {
      if (record && key in record) continue
      if (!editedWhileLoading.has(key) && now[key] === defaults[key]) this.stored[key] = defaults[key]
    }
    this.target = 'database'
    // Without a record this is the one-time copy, written even when empty so the copy happens only once.
    this.flush(!record)
  }

  private queueFlush() {
    if (this.flushQueued) return
    this.flushQueued = true
    // One merge for every set() in the same task, such as the settings tab saving several keys at once.
    void Promise.resolve().then(() => { this.flushQueued = false; this.flush() })
  }

  private flush(createRecord = false) {
    const persistence = this.persistence
    if (!persistence || this.disposed) return
    const values = readOutlineSettings(this)
    const now = this.snapshot(values)
    const patch: RawSettings = {}
    for (const key of KEYS) if (now[key] !== this.stored[key]) patch[key] = values[key]
    const keys = Object.keys(patch) as SettingKey[]
    if (keys.length === 0 && !createRecord) return
    for (const key of keys) this.stored[key] = now[key]
    this.writes = this.writes
      .then(() => persistence.merge(this.scope, patch))
      .catch((error: unknown) => {
        // Forget what this write claimed, so the next change writes these keys again.
        for (const key of keys) if (this.stored[key] === now[key]) delete this.stored[key]
        console.warn('[Outline View] Could not save settings.', error)
      })
  }

  private snapshot(values: OutlineSettings = readOutlineSettings(this)): Record<SettingKey, string> {
    return Object.fromEntries(KEYS.map(key => [key, JSON.stringify(values[key])])) as Record<SettingKey, string>
  }
}
