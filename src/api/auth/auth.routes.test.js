import { test } from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'
import fastifyRateLimit from '@fastify/rate-limit'

const initModels = (await import('../../models/init.js')).default
await initModels()
const { default: authRoutes } = await import('./auth.routes.js')

const app = Fastify()
app.register(fastifyRateLimit, { global: false })
app.register(authRoutes)

test('auth routes reject query operators instead of strings', async () => {
  const injected = { email: { $ne: null }, password: { $ne: null }, token: 'x', refreshToken: { $gt: '' } }
  for (const [method, url] of [['POST', '/token'], ['POST', '/refreshtoken'], ['PUT', '/password/request'], ['PUT', '/password']]) {
    const res = await app.inject({ method, url, payload: injected })
    assert.equal(res.statusCode, 400, `${method} ${url}`)
  }
})

test('login is limited to 10 attempts per minute', async () => {
  const codes = []
  for (let i = 0; i < 11; i++) {
    const res = await app.inject({ method: 'POST', url: '/token', payload: {} })
    codes.push(res.statusCode)
  }
  assert.equal(codes.at(-1), 429)
  assert.ok(codes.slice(0, 9).every(code => code === 400))
})
