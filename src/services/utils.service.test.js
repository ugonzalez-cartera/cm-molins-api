import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.MINIO_ENDPOINT = 'minio.test'
process.env.MINIO_ACCESS_KEY = 'key'
process.env.MINIO_SECRET_KEY = 'secret'
process.env.MINIO_BUCKET = 'bucket'
process.env.MINIO_USE_SSL = 'true'

const { getPublicUrl } = await import('./utils.service.js')

test('getPublicUrl escapes each path segment but keeps the folders', () => {
  assert.equal(
    getPublicUrl('production-carteracm/investees/Logo #2?.png'),
    'https://minio.test/bucket/production-carteracm/investees/Logo%20%232%3F.png',
  )
})
