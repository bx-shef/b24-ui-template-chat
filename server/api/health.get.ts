import build from '../vibecode-build.json'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { ok: true, revision: build.revision }
})
