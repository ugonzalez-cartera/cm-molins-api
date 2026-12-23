import { getToken, refreshToken, requestResetPassword, resetPassword } from './auth.handlers.js'
import { configAllowance } from '../../services/authorization.service.js'
import config from '../../config.js'

// Only strings reach the queries: an object like `{ "$ne": null }` would match any user.
function bodyOf (...fields) {
  return {
    body: {
      type: 'object',
      required: fields,
      properties: Object.fromEntries(fields.map(field => [field, { type: 'string', minLength: 1 }])),
    },
  }
}

async function routes (fastify, opts) {
  // Set global authorization config
  opts.config = configAllowance(config.roleGroups.guest)

  fastify.post('/token', { ...opts, schema: bodyOf('email', 'password') }, getToken)

  fastify.post('/refreshtoken', { ...opts, schema: bodyOf('refreshToken') }, refreshToken)

  fastify.put('/password/request', { ...opts, schema: bodyOf('email') }, requestResetPassword)

  fastify.put('/password', { ...opts, schema: bodyOf('email', 'password', 'token') }, resetPassword)
}

export default routes
