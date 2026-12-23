'use strict'

// Logos are read fully into memory (toBuffer), so keep them far below the global 200 MB limit.
const logoLimits = { limits: { fileSize: 5 * 1024 * 1024 } }

import investeesService from './investees.service.js'

// --------------------
async function getInvestees (req) {
  const { page, type, limit, sort, term } = req.query

  const { docs, docCount } = await investeesService.getInvestees({ page, type, limit, sort, term })
  return { docs, docCount }
}

// --------------------
async function fetchInvesteeById (req) {
  const { investeeId } = req.params

  const investee = await investeesService.getInvesteeById(investeeId)
  return investee
}

// --------------------
async function createInvestee (req) {
  const { id: userId } = req.user

  const file = await req.file(logoLimits)
  const { investeeData, investeeFile } = file.fields
  const investee = await investeesService.createInvestee(investeeData, investeeFile, userId)
  return investee
}

// --------------------
async function updateInvesteeImage (req) {
  const { id: userId } = req.user
  const { investeeId } = req.params

  const file = await req.file(logoLimits)
  const investee = await investeesService.updateInvesteeImage(investeeId, userId, file)
  return investee
}

async function updateInvestee (req) {
  const {  id: userId } = req.user
  const { investeeId } = req.params
  const {  name, type, investedAt, disinvestedAt, websiteUrl, headquarters, description } = req.body || {}

  const investee = await investeesService.updateInvestee(
    investeeId,
    userId,
    { name, type, investedAt, disinvestedAt, websiteUrl, headquarters, description },
  )
  return investee
}

// --------------------
async function deleteInvestee (req) {
  const { investeeId } = req.params
  await investeesService.deleteInvestee(investeeId)

  return { msg: 'Ok' }
}

export default {
  getInvestees,
  fetchInvesteeById,
  createInvestee,
  updateInvestee,
  updateInvesteeImage,
  deleteInvestee,
}
