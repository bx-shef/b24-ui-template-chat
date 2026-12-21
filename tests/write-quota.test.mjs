import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createWriteQuota } from '../server/utils/writeQuota.ts'

test('write quotas isolate visitors, cap total writes and reset after the window', () => {
  const take = createWriteQuota(2, 3)
  const now = 3_600_000
  assert.equal(take(['visitor-a'], now), 0)
  assert.equal(take(['visitor-a'], now), 0)
  assert.equal(take(['visitor-a'], now + 1000), 3599)
  assert.equal(take(['visitor-b'], now), 0)
  assert.equal(take(['visitor-c'], now), 3600)
  assert.equal(take(['visitor-a'], now + 3_600_000), 0)
})
