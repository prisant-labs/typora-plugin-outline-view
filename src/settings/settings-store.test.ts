import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UpdateStore } from '../update/update-store'
import { SettingsStore } from './settings-store'

const DATABASE = 'outline-view-settings-synthetic-test'
const GLOBAL = '/synthetic/global/.typora'
const VAULT = '/synthetic/vault/.typora'
const stores: Array<{ close(): Promise<void> }> = []
beforeEach(() => { vi.stubGlobal('indexedDB', new IDBFactory()) })
afterEach(async () => {
  await Promise.all(stores.splice(0).map(store => store.close()))
  vi.unstubAllGlobals()
})
function track<T extends { close(): Promise<void> }>(store: T) { stores.push(store); return store }

describe('SettingsStore', () => {
  it('reads no record before anything is stored', async () => {
    await expect(track(new SettingsStore(DATABASE)).read(GLOBAL)).resolves.toBeUndefined()
  })

  it('merges changes into the stored record instead of replacing it', async () => {
    const store = track(new SettingsStore(DATABASE))
    await store.merge(GLOBAL, { autoOpen: true, minHeadingLevel: 2 })
    await store.merge(GLOBAL, { minHeadingLevel: 3 })
    await expect(track(new SettingsStore(DATABASE)).read(GLOBAL)).resolves.toEqual({ autoOpen: true, minHeadingLevel: 3 })
  })

  it('keeps one record per Core config folder', async () => {
    const store = track(new SettingsStore(DATABASE))
    await store.merge(GLOBAL, { autoOpen: true })
    await store.merge(VAULT, { autoOpen: false })
    await expect(store.read(GLOBAL)).resolves.toEqual({ autoOpen: true })
    await expect(store.read(VAULT)).resolves.toEqual({ autoOpen: false })
  })

  it('applies concurrent changes from two windows without losing either', async () => {
    const first = track(new SettingsStore(DATABASE)), second = track(new SettingsStore(DATABASE))
    await Promise.all([first.merge(GLOBAL, { autoOpen: true }), second.merge(GLOBAL, { wrapHeadingLabels: false })])
    await expect(first.read(GLOBAL)).resolves.toEqual({ autoOpen: true, wrapHeadingLabels: false })
  })

  it('shares the update record\'s database and object store without touching the update record', async () => {
    const updates = track(new UpdateStore())
    await updates.update(() => ({ checkForUpdates: false }))
    const settings = track(new SettingsStore())
    await settings.merge(GLOBAL, { autoOpen: true })
    expect((await indexedDB.databases()).map(database => database.name)).toEqual(['prisant-labs.outline-view'])
    await expect(track(new UpdateStore()).read()).resolves.toEqual({ checkForUpdates: false })
    await expect(track(new SettingsStore()).read(GLOBAL)).resolves.toEqual({ autoOpen: true })
  })

  it('reads a malformed record as an empty one rather than no record', async () => {
    const store = track(new SettingsStore(DATABASE))
    await store.merge(GLOBAL, { autoOpen: true })
    await store.close()
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('state', 'readwrite')
      transaction.objectStore('state').put('garbage', `settings:${GLOBAL}`)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
    database.close()
    await expect(track(new SettingsStore(DATABASE)).read(GLOBAL)).resolves.toEqual({})
  })

  it('rejects reads and writes when IndexedDB is unavailable, so the caller can tell that apart from no record', async () => {
    vi.stubGlobal('indexedDB', undefined)
    const store = track(new SettingsStore(DATABASE))
    await expect(store.read(GLOBAL)).rejects.toThrow()
    await expect(store.merge(GLOBAL, { autoOpen: true })).rejects.toThrow()
  })
})
