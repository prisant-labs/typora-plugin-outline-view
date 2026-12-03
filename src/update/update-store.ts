import { StateDatabase, STATE_STORE } from '../storage/state-database'
import type { UpdateRecord, UpdateRecordStore } from './update-check'

const KEY = 'updates'

function normalize(value: unknown): UpdateRecord {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const record: UpdateRecord = { checkForUpdates: typeof raw.checkForUpdates === 'boolean' ? raw.checkForUpdates : true }
  const checked = raw.checked && typeof raw.checked === 'object' ? raw.checked as Record<string, unknown> : undefined
  if (checked && typeof checked.at === 'number' && Number.isFinite(checked.at)) {
    record.checked = typeof checked.version === 'string' ? { at: checked.at, version: checked.version } : { at: checked.at }
  }
  return record
}

/**
 * The update setting and the last completed check, in Outline View's own IndexedDB database.
 * Kept out of PluginSettings: every window and vault shares one record, and an older
 * Outline View reads its settings file unchanged.
 */
export class UpdateStore implements UpdateRecordStore {
  private readonly database: StateDatabase

  constructor(databaseName?: string) { this.database = new StateDatabase(databaseName) }

  /** Never rejects: an unreadable record reads as automatic checks on and no previous check. */
  async read(): Promise<UpdateRecord> {
    try {
      const database = await this.database.open()
      return await new Promise<UpdateRecord>((resolve, reject) => {
        const request = database.transaction(STATE_STORE, 'readonly').objectStore(STATE_STORE).get(KEY)
        request.onsuccess = () => resolve(normalize(request.result))
        request.onerror = () => reject(request.error)
      })
    } catch { return normalize(undefined) }
  }

  /** Reads, changes and writes the record in one transaction, so two windows never overwrite each other's change. */
  async update(change: (record: UpdateRecord) => UpdateRecord): Promise<UpdateRecord> {
    const database = await this.database.open()
    return new Promise<UpdateRecord>((resolve, reject) => {
      const transaction = database.transaction(STATE_STORE, 'readwrite')
      const store = transaction.objectStore(STATE_STORE)
      let result: UpdateRecord, failure: unknown
      transaction.oncomplete = () => resolve(result)
      transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('The update setting could not be saved.'))
      const request = store.get(KEY)
      request.onsuccess = () => {
        try {
          result = normalize(change(normalize(request.result)))
          store.put(result, KEY)
        } catch (error) { failure = error; transaction.abort() }
      }
    })
  }

  close(): Promise<void> { return this.database.close() }
}
