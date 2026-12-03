import { IDBFactory } from 'fake-indexeddb'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_OUTLINE_SETTINGS, type OutlineSettings } from './model'
import { OutlinePluginSettings, type SettingsPersistence } from './outline-settings'
import { SettingsStore } from './settings-store'

const SCOPE = '/synthetic/global/.typora'
const MANIFEST = { id: 'prisant-labs.outline-view', name: 'Outline View' }

type Raw = Record<string, unknown>

/** An in-memory stand-in for the IndexedDB record, with hooks to delay or fail a call. */
function memoryStore(initial?: Raw) {
  const records = new Map<string, Raw>()
  if (initial) records.set(SCOPE, { ...initial })
  const calls = { read: 0, merges: [] as Array<[string, Raw]> }
  let readGate: Promise<void> | undefined
  let failMerge = false
  const store: SettingsPersistence = {
    async read(scope) {
      calls.read++
      if (readGate) await readGate
      const record = records.get(scope)
      return record ? { ...record } : undefined
    },
    async merge(scope, patch) {
      calls.merges.push([scope, { ...patch }])
      if (failMerge) throw new Error('Synthetic write failure')
      records.set(scope, { ...(records.get(scope) ?? {}), ...patch })
    },
  }
  return {
    store, records, calls,
    holdRead() { let release!: () => void; readGate = new Promise<void>(resolve => { release = resolve }); return release },
    failMerges(fail: boolean) { failMerge = fail },
  }
}

function createSettings(file: Partial<OutlineSettings>, store: SettingsPersistence | undefined, scope = SCOPE) {
  const settings = new OutlinePluginSettings({} as never, { ...MANIFEST, __settings: file } as never, store, scope)
  settings.setDefault(DEFAULT_OUTLINE_SETTINGS)
  return settings as OutlinePluginSettings & { fileWrites: unknown[] }
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

afterEach(() => { vi.unstubAllGlobals() })

describe('OutlinePluginSettings', () => {
  it('copies the changed settings from the file into IndexedDB once when no record exists, without writing the file', async () => {
    const memory = memoryStore()
    const settings = createSettings({ autoOpen: true, minHeadingLevel: 2 }, memory.store)

    await settings.start()
    await settings.whenSaved()

    expect(memory.calls.merges).toHaveLength(1)
    // Defaults stay out of the record, so a later default change still reaches this user, as it did with the file.
    expect(memory.records.get(SCOPE)).toEqual({ autoOpen: true, minHeadingLevel: 2 })
    expect(settings.fileWrites).toEqual([])
  })

  it('creates an empty record when the file holds only defaults, so the copy happens once', async () => {
    const memory = memoryStore()
    await createSettings({}, memory.store).start()
    expect(memory.records.get(SCOPE)).toEqual({})

    const again = createSettings({}, memory.store)
    await again.start()
    await again.whenSaved()
    expect(memory.calls.merges).toHaveLength(1)
  })

  it('does not write defaults for settings missing from an existing record', async () => {
    const memory = memoryStore({ autoOpen: true })
    const settings = createSettings({}, memory.store)
    await settings.start()
    await settings.whenSaved()
    expect(memory.calls.merges).toEqual([])
    expect(settings.get('autoOpen')).toBe(true)
  })

  it('writes a setting changed back to its default when the record holds another value', async () => {
    const memory = memoryStore({ autoOpen: true })
    const settings = createSettings({}, memory.store)
    await settings.start()
    settings.set('autoOpen', false)
    await settings.whenSaved()
    expect(memory.records.get(SCOPE)).toEqual({ autoOpen: false })
  })

  it('does nothing when the record arrives after dispose, and stores a change made just before it', async () => {
    const memory = memoryStore({ autoOpen: true })
    const release = memory.holdRead()
    const late = createSettings({}, memory.store)
    const started = late.start()
    late.dispose()
    release()
    await started
    await late.whenSaved()
    expect(late.get('autoOpen')).toBe(false)
    expect(memory.calls.merges).toEqual([])

    const settings = createSettings({}, memory.store)
    await settings.start()
    settings.set('wrapHeadingLabels', false)
    settings.dispose()
    await settings.whenSaved()
    settings.set('maxHeadingLevel', 3)
    await settings.whenSaved()
    expect(memory.records.get(SCOPE)).toEqual({ autoOpen: true, wrapHeadingLabels: false })
  })

  it('applies the stored record over the file values and tells listeners, without writing anything back', async () => {
    const memory = memoryStore({ ...DEFAULT_OUTLINE_SETTINGS, autoOpen: false, maxHeadingLevel: 3 })
    const settings = createSettings({ autoOpen: true }, memory.store)
    const changed: string[] = []
    settings.onChange('*', key => { changed.push(String(key)) })

    await settings.start()
    await settings.whenSaved()

    expect(settings.get('autoOpen')).toBe(false)
    expect(settings.get('maxHeadingLevel')).toBe(3)
    expect(changed.sort()).toEqual(['autoOpen', 'maxHeadingLevel'])
    expect(memory.calls.merges).toEqual([])
    expect(settings.fileWrites).toEqual([])
  })

  it('normalizes a malformed stored value instead of applying it', async () => {
    const memory = memoryStore({ ...DEFAULT_OUTLINE_SETTINGS, minHeadingLevel: 'seven' })
    const settings = createSettings({ minHeadingLevel: 2 }, memory.store)
    await settings.start()
    expect(settings.get('minHeadingLevel')).toBe(DEFAULT_OUTLINE_SETTINGS.minHeadingLevel)
  })

  it('writes each later change to IndexedDB as one merge of the changed keys, and never to the file', async () => {
    const memory = memoryStore({ ...DEFAULT_OUTLINE_SETTINGS })
    const settings = createSettings({}, memory.store)
    await settings.start()

    settings.set('autoOpen', true)
    settings.set('wrapHeadingLabels', false)
    await settings.whenSaved()

    expect(memory.calls.merges).toEqual([[SCOPE, { autoOpen: true, wrapHeadingLabels: false }]])
    expect(settings.fileWrites).toEqual([])
  })

  it('writes to the record of its own config folder', async () => {
    const memory = memoryStore()
    const settings = createSettings({}, memory.store, '/synthetic/vault/.typora')
    await settings.start()
    settings.set('autoOpen', true)
    await settings.whenSaved()
    expect(memory.records.get(SCOPE)).toBeUndefined()
    expect(memory.records.get('/synthetic/vault/.typora')).toMatchObject({ autoOpen: true })
  })

  it('keeps a change made while the record is still loading, and stores it', async () => {
    const memory = memoryStore({ ...DEFAULT_OUTLINE_SETTINGS, autoOpen: false, maxHeadingLevel: 3 })
    const release = memory.holdRead()
    const settings = createSettings({}, memory.store)
    const started = settings.start()

    settings.set('autoOpen', true)
    release()
    await started
    await settings.whenSaved()

    expect(settings.get('autoOpen')).toBe(true)
    expect(settings.get('maxHeadingLevel')).toBe(3)
    expect(memory.records.get(SCOPE)).toMatchObject({ autoOpen: true, maxHeadingLevel: 3 })
    expect(settings.fileWrites).toEqual([])
  })

  it('falls back to the settings file when IndexedDB cannot be read, and does not throw', async () => {
    const settings = createSettings({ autoOpen: true }, {
      read: async () => { throw new Error('Synthetic unavailable storage') },
      merge: async () => { throw new Error('Synthetic unavailable storage') },
    })

    await expect(settings.start()).resolves.toBeUndefined()
    expect(settings.get('autoOpen')).toBe(true)
    settings.set('autoOpen', false)

    expect(settings.fileWrites).toHaveLength(1)
  })

  it('falls back to the settings file when no store is given', async () => {
    const settings = createSettings({}, undefined)
    await settings.start()
    settings.set('autoOpen', true)
    expect(settings.fileWrites).toHaveLength(1)
  })

  it('saves a change made while loading to the file when IndexedDB turns out to be unavailable', async () => {
    let fail!: (error: Error) => void
    const settings = createSettings({}, {
      read: () => new Promise((_resolve, reject) => { fail = reject }),
      merge: async () => {},
    })
    const started = settings.start()
    settings.set('autoOpen', true)
    expect(settings.fileWrites).toEqual([])
    fail(new Error('Synthetic unavailable storage'))
    await started
    expect(settings.fileWrites).toHaveLength(1)
  })

  it('keeps working after a failed write and writes the change again with the next one', async () => {
    const memory = memoryStore({ ...DEFAULT_OUTLINE_SETTINGS })
    const settings = createSettings({}, memory.store)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await settings.start()

    memory.failMerges(true)
    settings.set('autoOpen', true)
    await settings.whenSaved()
    expect(warn).toHaveBeenCalled()

    memory.failMerges(false)
    settings.set('wrapHeadingLabels', false)
    await settings.whenSaved()

    expect(memory.records.get(SCOPE)).toMatchObject({ autoOpen: true, wrapHeadingLabels: false })
    expect(settings.fileWrites).toEqual([])
    warn.mockRestore()
  })

  it('works end to end with the IndexedDB store across a restart', async () => {
    vi.stubGlobal('indexedDB', new IDBFactory())
    const firstStore = new SettingsStore('outline-view-settings-restart-test')
    const first = createSettings({ autoOpen: true }, firstStore)
    await first.start()
    first.set('maxHeadingLevel', 4)
    await first.whenSaved()
    await firstStore.close()

    // The settings file never changed, so the second start still sees the old file values.
    const secondStore = new SettingsStore('outline-view-settings-restart-test')
    const second = createSettings({ autoOpen: true }, secondStore)
    await second.start()
    await flush()

    expect(second.get('autoOpen')).toBe(true)
    expect(second.get('maxHeadingLevel')).toBe(4)
    expect(first.fileWrites).toEqual([])
    expect(second.fileWrites).toEqual([])
    await secondStore.close()
  })
})
