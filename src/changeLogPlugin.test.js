import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'

const initModels = (await import('./models/init.js')).default
await initModels()

const Investees = mongoose.model('Investee')
const Councils = mongoose.model('Council')
const ChangeLogs = mongoose.model('ChangeLog')

let mongo
before(async () => {
  mongo = await MongoMemoryServer.create()
  await mongoose.connect(mongo.getUri())
})
after(async () => {
  await mongoose.disconnect()
  await mongo.stop()
})

const changesOf = async (id) => (await ChangeLogs.findById(id).lean())?.changes ?? []

function newInvestee () {
  return new Investees({
    name: 'Alpha',
    type: 'industry',
    logoUrl: 'https://x/logo.png',
    publicId: 'x/logo.png',
    description: { es: 'es', en: 'en', ca: 'ca' },
  })
}

test('save() logs each changed field with the author passed in the options', async () => {
  const investee = newInvestee()
  await investee.save({ updatedBy: 'usr_creator' })
  assert.deepEqual(await changesOf(investee._id), [], 'creating a document logs nothing')

  investee.name = 'Beta'
  investee.description.es = 'nuevo'
  await investee.save({ updatedBy: 'usr_editor' })

  const changes = await changesOf(investee._id)
  assert.deepEqual(
    changes.map(({ key, old, new: value, updatedBy }) => ({ key, old, new: value, updatedBy })),
    [
      { key: 'name', old: 'Alpha', new: 'Beta', updatedBy: 'usr_editor' },
      { key: 'description.es', old: 'es', new: 'nuevo', updatedBy: 'usr_editor' },
    ],
  )
})

test('save() without an author logs SYSTEM', async () => {
  const investee = newInvestee()
  await investee.save()
  investee.name = 'Gamma'
  await investee.save()

  const [change] = await changesOf(investee._id)
  assert.equal(change.updatedBy, 'SYSTEM')
})

test('findOneAndUpdate() and updateOne() log the author passed in the query options', async () => {
  const council = await new Councils({ year: 2030, month: 1, date: new Date('2030-02-01') }).save()

  await Councils.findOneAndUpdate({ _id: council._id }, { $set: { 'agenda.description': 'A' } }, { returnDocument: 'after', updatedBy: 'usr_a' })
  await Councils.updateOne({ _id: council._id }, { $set: { 'agenda.description': 'B' } }, { updatedBy: 'usr_b' })

  const changes = await changesOf(council._id)
  assert.deepEqual(
    changes.filter(c => c.key === 'agenda.description').map(c => [c.new, c.updatedBy]),
    [['A', 'usr_a'], ['B', 'usr_b']],
  )
})
