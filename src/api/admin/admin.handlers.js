'use strict'

import mongoose from 'mongoose'

const ChangeLogs = mongoose.model('ChangeLog')
const Users = mongoose.model('User')

export async function getChangelogs (req) {
  const { logId } = req.params

  const changeLogs = await ChangeLogs.findOne({ _id: logId }).lean()

  if (!changeLogs) return { docs: [], changesCount: 0 }

  // One query for all authors instead of one per change (up to 200).
  const authorIds = [...new Set(changeLogs.changes.map(log => log.updatedBy))]
  const authors = await Users.find({ _id: { $in: authorIds } }).select('givenName familyName roles').lean()
  const authorsById = new Map(authors.map(user => [user._id, user]))

  const populatedLogs = changeLogs.changes.map(log => {
    const user = authorsById.get(log.updatedBy)
    return {
      ...log,
      updatedBy: {
        _id: log.updatedBy,
        givenName: user?.givenName,
        familyName: user?.familyName,
        roles: user?.roles,
      },
    }
  })

  return {
    docs: populatedLogs.reverse(),
    changesCount: changeLogs.changes.length || 0,
  }
}
