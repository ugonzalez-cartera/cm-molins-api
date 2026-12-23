import mongoose from 'mongoose'

import { allowPublicInvesteeLogos } from './services/utils.service.js'

// Run the server
export async function start () {
  try {
    if (!process.env.BO_URL) console.error(' !! BO_URL is not set: email links will be broken.')

    // Connect to MongoDB first.
    mongoose.set('strictQuery', true)
    await mongoose.connect(process.env.MONGODB_URL, { autoIndex: false })
    console.info('\n==> Connected to MongoDB.\n')

    // Not awaited: a sleeping MinIO must not block the API from starting. Errors are logged inside.
    allowPublicInvesteeLogos()

    // Since fastifyApp requires the connection to MongoDB to be established, we require it here exceptionally.
    const { fastify: fastifyApp } = await import('./app.js')
    const host = ("RENDER" in process.env) ? `0.0.0.0` : 'localhost'

    // Then start listening on the specific port.
    await fastifyApp.listen({ host, port: process.env.PORT || 80 })
    if (process.env.NODE_ENV === 'development') {
      fastifyApp.log.info('\n' + fastifyApp.printRoutes({ commonPrefix: false }))
    }
    console.info(
      '\n===========================================================================' +
      `\n CM API ready / Port: ${fastifyApp.server.address().port} / NODE_ENV: ${process.env.NODE_ENV} / Fastify v.${fastifyApp.version}` +
      '\n===========================================================================',
    )
  } catch (err) {
    console.error(err)
    process.exit(1)
  }
}
