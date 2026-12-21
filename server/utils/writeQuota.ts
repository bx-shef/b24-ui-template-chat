const HOUR = 3_600_000

/** Fixed hourly windows for writes. The stand limit also bounds the number of stored visitor keys. */
export function createWriteQuota(visitorLimit: number, standLimit: number) {
  let windowStart = 0
  let total = 0
  const visitors = new Map<string, number>()

  return (keys: string[], now = Date.now()): number => {
    if (now >= windowStart + HOUR) {
      windowStart = now
      total = 0
      visitors.clear()
    }

    if (total >= standLimit || keys.some(key => (visitors.get(key) ?? 0) >= visitorLimit)) {
      return Math.max(1, Math.ceil((windowStart + HOUR - now) / 1000))
    }

    for (const key of keys) visitors.set(key, (visitors.get(key) ?? 0) + 1)
    total++
    return 0
  }
}
