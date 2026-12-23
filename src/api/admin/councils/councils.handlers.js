'use strict'

import councilsService from './councils.service.js'

// --------------------
async function createCouncil (req) {
  let newCouncil

  if (req.isMultipart()) {
    const parts = req.files()
    newCouncil = await councilsService.createCouncilWithFiles(parts)
  } else {
    const { date, agenda } = req.body || {}
    newCouncil = await councilsService.createCouncilRegular({ date, agenda })
  }

  return newCouncil
}

// --------------------
async function deleteCouncilYear (req) {
  const { councilYear } = req.params

  await councilsService.deleteCouncilYear(Number(councilYear))
  return { message: 'OK' }
}

// --------------------
async function deleteCouncil (req) {
  const { councilId } = req.params

  await councilsService.deleteCouncil(councilId)
  return { message: 'OK' }
}

// --------------------
async function updateCouncil (req) {
  const { id: userId } = req.user
  const { councilId } = req.params

  const { agenda, minutes, date } = req.body || {}

  const council = await councilsService.updateCouncil(councilId, userId, { agenda, minutes, date })
  return council
}

// --------------------
async function updateCouncilFileResource (req) {
  const {  id: userId } = req.user
  const { councilId, resource } = req.params

  const file = await req?.file()
  await councilsService.updateCouncilFileResource({ councilId, resource, file, userId })
}

// --------------------
async function deleteCouncilFileResource (req) {
  const { councilId, resource } = req.params

  await councilsService.deleteCouncilFileResource(councilId, resource)
  return { message: 'OK' }
}

// --------------------
async function deleteCouncilDoc (req) {
  const {  id: userId } = req.user
  const { councilId, docId } = req.params

  const decodedDocId = decodeURIComponent(docId)

  await councilsService.deleteCouncilDoc(councilId, decodedDocId, userId)

  return { message: 'OK' }
}

// --------------------
async function createCouncilDocs (req) {
  const { id: userId } = req.user
  const { councilId } = req.params

  const parts = req.files()
  await councilsService.createCouncilDocs(councilId, parts, userId)
}

// --------------------
async function getAvailableCallCouncils () {
  const councils = await councilsService.getAvailableCallCouncils()
  return councils
}

// --------------------
async function createCouncilCall (req) {
  const { id: userId } = req.user
  const { councilId } = req.params
  const { callData } = req.body

  const council = await councilsService.createCouncilCall({ councilId, callData, userId })
  return council
}

export default {
  createCouncil,
  deleteCouncilYear,
  deleteCouncil,
  updateCouncil,
  createCouncilDocs,
  deleteCouncilDoc,
  createCouncilCall,
  getAvailableCallCouncils,
  updateCouncilFileResource,
  deleteCouncilFileResource,
}
