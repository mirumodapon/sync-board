import type { EngineSnapshot } from '@sync-board/core'

/** A solo (offline) board saved in IndexedDB. */
export interface SoloBoardRecord {
  boardId: string
  title: string
  sportId: string
  layoutId: string
  snapshot: EngineSnapshot
  updatedAt: number
}

const DB = 'sync-board'
const STORE = 'boards'

let dbPromise: Promise<IDBDatabase> | null = null
function db(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => {
      const d = req.result
      if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'boardId' })
      if (!d.objectStoreNames.contains('prefs')) d.createObjectStore('prefs')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

function tx<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const t = d.transaction(STORE, mode)
        const req = run(t.objectStore(STORE))
        t.oncomplete = () => resolve(req.result)
        t.onerror = () => reject(t.error)
        t.onabort = () => reject(t.error)
      }),
  )
}

export const soloStore = {
  get: (boardId: string) => tx<SoloBoardRecord | undefined>('readonly', (s) => s.get(boardId)),
  put: (record: SoloBoardRecord) => tx('readwrite', (s) => s.put(record)).then(() => undefined),
  /**
   * Saves unless the stored board is newer. A window that is closing may finish its write after
   * the next host has already saved; this keeps that late write from winning.
   */
  putIfNewer: (record: SoloBoardRecord) =>
    db().then(
      (d) =>
        new Promise<boolean>((resolve, reject) => {
          const t = d.transaction(STORE, 'readwrite')
          const store = t.objectStore(STORE)
          let written = false
          const get = store.get(record.boardId)
          get.onsuccess = () => {
            const cur = get.result as SoloBoardRecord | undefined
            // A deleted board stays deleted.
            if (!cur || cur.snapshot.state.version > record.snapshot.state.version) return
            store.put(record)
            written = true
          }
          t.oncomplete = () => resolve(written)
          t.onerror = () => reject(t.error)
        }),
    ),
  remove: (boardId: string) => tx('readwrite', (s) => s.delete(boardId)).then(() => undefined),
  async list(): Promise<SoloBoardRecord[]> {
    const all = await tx<SoloBoardRecord[]>('readonly', (s) => s.getAll())
    return all.sort((a, b) => b.updatedAt - a.updatedAt)
  },
}

/** Ask the browser not to evict our data under storage pressure (best effort). */
export async function persistStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
