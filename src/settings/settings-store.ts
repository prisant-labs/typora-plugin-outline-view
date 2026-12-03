import { StateDatabase, STATE_STORE } from '../storage/state-database'

type RawSettings = Record<string, unknown>

/**
 * D027: Outline View's settings, one record per Community Plugin Core config folder, in Outline View's own
 * IndexedDB database. Core keeps separate settings for a folder that has its own `.typora` folder, and this
 * store keeps that separation: the key is `settings:` followed by Core's config folder path.
 *
 * Writes never touch the settings file, so on macOS a settings change never runs a shell command.
 */
export class SettingsStore {
  private readonly database: StateDatabase

  constructor(databaseName?: string) { this.database = new StateDatabase(databaseName) }

  /**
   * Resolves to undefined when this config folder has no record yet. Rejects when IndexedDB cannot be read,
   * so the caller can tell storage it cannot use apart from a first start.
   */
  async read(scope: string): Promise<RawSettings | undefined> {
    const database = await this.database.open()
    return new Promise<RawSettings | undefined>((resolve, reject) => {
      const request = database.transaction(STATE_STORE, 'readonly').objectStore(STATE_STORE).get(key(scope))
      request.onsuccess = () => resolve(request.result === undefined ? undefined : settingsOf(request.result))
      request.onerror = () => reject(request.error)
    })
  }

  /** Reads, merges and writes in one transaction, so two windows changing different settings keep both changes. */
  async merge(scope: string, patch: RawSettings): Promise<void> {
    const database = await this.database.open()
    return new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STATE_STORE, 'readwrite')
      const store = transaction.objectStore(STATE_STORE)
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error ?? new Error('Outline View settings could not be saved.'))
      const request = store.get(key(scope))
      request.onsuccess = () => {
        store.put({ version: 1, settings: { ...settingsOf(request.result), ...patch } }, key(scope))
      }
    })
  }

  close(): Promise<void> { return this.database.close() }
}

function key(scope: string) { return `settings:${scope}` }

function settingsOf(record: unknown): RawSettings {
  const settings = record && typeof record === 'object' ? (record as { settings?: unknown }).settings : undefined
  return settings && typeof settings === 'object' && !Array.isArray(settings) ? { ...settings as RawSettings } : {}
}
