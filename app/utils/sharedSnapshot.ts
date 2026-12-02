export type SnapshotMessage = { role: 'user' | 'assistant'; text: string }
export type Snapshot = { version: 1; title: string; messages: SnapshotMessage[] }

const prefix = '#snapshot='
export const maxSnapshotFragment = 12_000
const maxMessages = 32
const maxTitleLength = 200
const maxTextLength = 8_000

export function isSnapshotPath(path: string) {
  return /^\/share\/?$/i.test(path)
}

function validText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.length <= limit && !!value.trim() && !value.includes('\u0000')
}

function validMessage(value: unknown): value is SnapshotMessage {
  if (!value || typeof value !== 'object') return false
  const message = value as Partial<SnapshotMessage>
  return (
    Object.keys(message).length === 2 &&
    (message.role === 'user' || message.role === 'assistant') &&
    validText(message.text, maxTextLength)
  )
}

function validSnapshot(value: unknown): value is Snapshot {
  if (!value || typeof value !== 'object') return false
  const snapshot = value as Partial<Snapshot>
  return (
    Object.keys(snapshot).length === 3 &&
    snapshot.version === 1 &&
    validText(snapshot.title, maxTitleLength) &&
    Array.isArray(snapshot.messages) &&
    snapshot.messages.length > 0 &&
    snapshot.messages.length <= maxMessages &&
    snapshot.messages.every(validMessage)
  )
}

export function encodeSnapshot(title: string, messages: SnapshotMessage[]) {
  const snapshot = { version: 1, title, messages }
  if (!validSnapshot(snapshot)) return null

  const json = JSON.stringify(snapshot)
  const bytes = new TextEncoder().encode(json)
  if (Math.ceil((bytes.length * 4) / 3) + prefix.length > maxSnapshotFragment) return null

  return prefix + btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeSnapshot(fragment: string): Snapshot | null {
  if (fragment.length > maxSnapshotFragment || !fragment.startsWith(prefix)) return null
  const payload = fragment.slice(prefix.length)
  if (!/^[A-Za-z0-9_-]+$/.test(payload)) return null

  try {
    const bytes = Uint8Array.from(atob(payload.replace(/-/g, '+').replace(/_/g, '/')), (char) =>
      char.charCodeAt(0)
    )
    const snapshot: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    return validSnapshot(snapshot) ? snapshot : null
  } catch {
    return null
  }
}
