import { sendSave, VoiceApiError } from "./api.ts"

// Saves made without internet wait here (on the phone) and are sent, in order, when the
// connection is back. Each carries its clientRef so a save that is sent twice is stored once.
// Only the structured record and transcript are queued — never audio.

export type SaveFlow = "register" | "attendance" | "complaint" | "workday"
export interface OutboxItem {
  clientRef: string
  flow: SaveFlow
  payload: Record<string, unknown>
  createdAt: number
  tries: number
}

const KEY = "pehchaan.voice.outbox"
const DONE_KEY = "pehchaan.voice.outbox.done"
const FAILED_KEY = "pehchaan.voice.outbox.failed"

const listeners = new Set<() => void>()

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or blocked: the item stays only in memory for this session */
  }
}

export function pendingItems(): OutboxItem[] {
  return read<OutboxItem[]>(KEY, [])
}
export function failedItems(): (OutboxItem & { error: string })[] {
  return read(FAILED_KEY, [])
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const emit = () => listeners.forEach((l) => l())

export function enqueue(flow: SaveFlow, payload: Record<string, unknown>, clientRef: string) {
  const items = pendingItems()
  if (!items.some((i) => i.clientRef === clientRef)) items.push({ clientRef, flow, payload, createdAt: Date.now(), tries: 0 })
  write(KEY, items)
  emit()
}

/** Results of synced saves, by clientRef (e.g. the employment id of a worker enrolled offline). */
function doneResults(): Record<string, Record<string, unknown>> {
  return read(DONE_KEY, {})
}

/**
 * Resolves `employmentRefs` (workers enrolled offline) into employment ids, or returns null when
 * one of them hasn't synced yet.
 */
export function resolveRefs(payload: Record<string, unknown>): Record<string, unknown> | null {
  const refs = (payload.employmentRefs as string[] | undefined) ?? []
  const done = doneResults()
  const ids = [...((payload.employmentIds as string[]) ?? [])]
  for (const ref of refs) {
    const id = done[ref]?.employmentId as string | undefined
    if (!id) return null
    ids.push(id)
  }
  const { employmentRefs: _drop, ...rest } = payload
  return { ...rest, employmentIds: ids }
}

let syncing: Promise<{ synced: number; failed: number }> | null = null

/** Sends everything queued, oldest first. Stops at the first network failure. */
export function syncOutbox(): Promise<{ synced: number; failed: number }> {
  syncing ??= (async () => {
    let synced = 0
    let failed = 0
    try {
      for (const item of pendingItems()) {
        const payload = item.flow === "attendance" ? resolveRefs(item.payload) : item.payload
        if (!payload) continue // waits for the enrolment it depends on
        try {
          const result = await sendSave(item.flow, payload)
          const done = doneResults()
          done[item.clientRef] = result
          write(DONE_KEY, done)
          write(KEY, pendingItems().filter((i) => i.clientRef !== item.clientRef))
          synced++
        } catch (err) {
          if (err instanceof VoiceApiError && (err.offline || err.status >= 500 || err.status === 429 || err.status === 401)) {
            write(KEY, pendingItems().map((i) => (i.clientRef === item.clientRef ? { ...i, tries: i.tries + 1 } : i)))
            break // try again later
          }
          // Rejected by the server (e.g. phone number taken): keep it visible, don't retry forever.
          write(KEY, pendingItems().filter((i) => i.clientRef !== item.clientRef))
          write(FAILED_KEY, [...failedItems(), { ...item, error: (err as Error).message }].slice(-20))
          failed++
        }
      }
    } finally {
      syncing = null
      emit()
    }
    return { synced, failed }
  })()
  return syncing
}

/** Clears a failed save from the list once it has been seen. */
export function dismissFailed(clientRef: string) {
  write(FAILED_KEY, failedItems().filter((i) => i.clientRef !== clientRef))
  emit()
}
