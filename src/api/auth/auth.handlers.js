'use strict'

import authorizationService from './auth.service.js'

// --------------------
export async function getToken (req) {
  const { email, password } = req.body

  const { token, refreshToken } = await authorizationService.getAuthToken({ email, password })
  return { token, refreshToken }
}

// --------------------
export async function refreshToken (req) {
  const { refreshToken } = req.body

  const token = await authorizationService.getRefreshToken(refreshToken)
  return { token }
}

// --------------------
export async function requestResetPassword (req) {
  const { email } = req.body

  await authorizationService.requestResetPassword(email)
}

// --------------------
export async function resetPassword (req) {
  const { email, password, token } = req.body

  await authorizationService.resetPassword({ email, password, token })
}
