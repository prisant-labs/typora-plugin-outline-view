/** Outline View's own IndexedDB database. Every Typora window shares it, whatever folder is open. */
export const STATE_DATABASE = 'prisant-labs.outline-view'

/** The one object store, created at version 1. Records are told apart by key, so a new record needs no version bump. */
export const STATE_STORE = 'state'

/**
 * One cached connection to the state database. IndexedDB lives inside Typora's web view, so reading and
 * writing it never runs a shell command, and macOS Typora never asks for confirmation.
 */
export class StateDatabase {
  private connection?: Promise<IDBDatabase>

  constructor(private readonly name = STATE_DATABASE) {}

  open(): Promise<IDBDatabase> {
    if (!this.connection) {
      const connection = new Promise<IDBDatabase>((resolve, reject) => {
        if (!globalThis.indexedDB) { reject(new Error('IndexedDB storage is unavailable in this Typora window')); return }
        const request = indexedDB.open(this.name, 1)
        // Whichever window opens a new database first creates the object store.
        request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STATE_STORE)) request.result.createObjectStore(STATE_STORE) }
        request.onsuccess = () => {
          const database = request.result
          const invalidate = () => { if (this.connection === connection) this.connection = undefined }
          database.onclose = invalidate
          database.onversionchange = () => { database.close(); invalidate() }
          resolve(database)
        }
        request.onerror = () => reject(request.error ?? new Error('Could not open Outline View storage'))
        request.onblocked = () => reject(new Error('Outline View storage is blocked by another window'))
      })
      this.connection = connection
      void connection.catch(() => { if (this.connection === connection) this.connection = undefined })
    }
    return this.connection
  }

  async close(): Promise<void> {
    const connection = this.connection
    this.connection = undefined
    if (connection) (await connection.catch(() => undefined))?.close()
  }
}
