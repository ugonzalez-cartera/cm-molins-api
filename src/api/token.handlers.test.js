import { test } from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'

process.env.API_SECRET = 'test-secret'
const initModels = (await import('../models/init.js')).default
await initModels()
const { verifyToken } = await import('./token.handlers.js')
const { default: authService } = await import('./auth/auth.service.js')

const sign = (payload) => jwt.sign(payload, process.env.API_SECRET)

async function callVerifyToken (token) {
  const req = { headers: { authorization: `Bearer ${token}` }, routeOptions: {}, url: '/test' }
  const reply = { status (code) { this.code = code; return this }, send () { return this } }
  await verifyToken(req, reply)
  return { user: req.user, status: reply.code }
}

test('access token with roles is accepted', async () => {
  const { user, status } = await callVerifyToken(sign({ sub: 'usr_1', roles: ['admin'] }))
  assert.equal(status, undefined)
  assert.deepEqual(user, { id: 'usr_1', roles: ['admin'] })
})

test('refresh and reset tokens cannot access the API', async () => {
  for (const type of ['refresh', 'reset']) {
    const { user, status } = await callVerifyToken(sign({ sub: 'usr_1', type }))
    assert.equal(status, 401)
    assert.equal(user, undefined)
  }
})

test('only refresh tokens can mint access tokens', async () => {
  for (const payload of [{ sub: 'usr_1', roles: ['admin'] }, { sub: 'usr_1', type: 'reset' }]) {
    await assert.rejects(authService.getRefreshToken(sign(payload)), { status: 401 })
  }
})
