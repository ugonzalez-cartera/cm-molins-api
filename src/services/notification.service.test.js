import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.BO_URL = 'https://bo.carteracm.com'
await import('../models/user-metadata.model.js')
const { newPasswordLink } = await import('./notification.service.js')

test('newPasswordLink points to BO_URL', () => {
  const link = newPasswordLink({ email: 'ana@cm.com', country: 'ca' }, 'abc')
  assert.equal(link, 'https://bo.carteracm.com/newpassword?email=ana@cm.com&key=abc&lang=ca')
})
