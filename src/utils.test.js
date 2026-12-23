import { test } from 'node:test'
import assert from 'node:assert/strict'
import Fastify from 'fastify'

import { CustomError, errorHandler } from './utils.js'

const app = Fastify()
app.setErrorHandler(errorHandler)
app.get('/custom', async () => { throw new CustomError({ title: 'Nope', detail: 'Not here', status: 404 }) })
app.get('/bug', async () => { null.boom })

test('a thrown CustomError becomes its status and JSON body', async () => {
  const res = await app.inject('/custom')
  assert.equal(res.statusCode, 404)
  assert.equal(res.json().title, 'Nope')
  assert.equal(res.json().instance, '/custom')
})

test('an unexpected error becomes a 500 instead of crashing the handler', async () => {
  const res = await app.inject('/bug')
  assert.equal(res.statusCode, 500)
})
