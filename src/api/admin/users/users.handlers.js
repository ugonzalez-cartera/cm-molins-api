import usersService from './users.service.js'

// --------------------
async function createUser (req) {
  const { email, givenName, familyName, roles } = req.body || {}

  const user = await usersService.createUser({ email, givenName, familyName, roles })
  return user
}

// --------------------
export async function getUsers (req) {
  const { id: userId } = req.user
  const { limit, page, sort, roles } = req.query || {}

  const { docs, docCount } = await usersService.getUsers({ userId, limit, page, sort, roles })
  return {
    docs,
    docCount,
  }
}

// --------------------
async function getUserById (req) {
  const { userId } = req.params

  const user = await usersService.getUserById(userId)
  return user
}

// --------------------
async function updateUser (req) {
  const { id: requesterId } = req.user
  const { userId } = req.params
  const { givenName, familyName, email, isNotActive, roles } = req.body

  const user = await usersService.updateUser({ requesterId, userId, givenName, familyName, email, roles, isNotActive })
  return user
}

// --------------------
async function deleteUser (req) {
  const { userId } = req.params
  await usersService.deleteUser(userId)
  return { message: 'OK' }
}

export default {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
}
