import { test } from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'

const initModels = (await import('../../models/init.js')).default
await initModels()
const { default: authRoutes } = await import('./auth.routes.js')

const app = Fastify()
app.register(authRoutes)

test('auth routes reject query operators instead of strings', async () => {
  const injected = { email: { $ne: null }, password: { $ne: null }, token: 'x', refreshToken: { $gt: '' } }
  for (const [method, url] of [['POST', '/token'], ['POST', '/refreshtoken'], ['PUT', '/password/request'], ['PUT', '/password']]) {
    const res = await app.inject({ method, url, payload: injected })
    assert.equal(res.statusCode, 400, `${method} ${url}`)
  }
})
