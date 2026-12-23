import { test } from 'node:test'
import assert from 'node:assert/strict'

const initModels = (await import('../../models/init.js')).default
await initModels()
const { default: authService } = await import('./auth.service.js')

test('resetPassword rejects a weak password before touching the database', async () => {
  await assert.rejects(
    authService.resetPassword({ email: 'ana@cm.com', password: 'a', token: 'x' }),
    { status: 400, title: '!! Weak password' },
  )
})
