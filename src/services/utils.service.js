'use strict'

import axios from 'axios'
import { customAlphabet } from 'nanoid'
import * as Minio from 'minio'

import config from '../config.js'

const useMinIO = !!(process.env.MINIO_ENDPOINT && process.env.MINIO_ACCESS_KEY && process.env.MINIO_SECRET_KEY)

const minioEndpoint = process.env.MINIO_ENDPOINT
const minioUseSSL = process.env.MINIO_USE_SSL === 'true'
const minioBucket = process.env.MINIO_BUCKET

const minioClient = useMinIO
  ? new Minio.Client({
    endPoint: minioEndpoint,
    useSSL: minioUseSSL,
    accessKey: process.env.MINIO_ACCESS_KEY,
    secretKey: process.env.MINIO_SECRET_KEY,
    region: process.env.MINIO_REGION || 'eu-west-2',
  })
  : null

// Password generation consts and function (defined here as it will be used extensively).
const numbers = '0123456789'
const alpha = 'abcdefghijklmnopqrstuvwxyz'
const upperCaseAlpha = alpha.toUpperCase()
const specialChars = '!@#&'
const allChars = numbers + alpha + upperCaseAlpha + specialChars
const newPassword = customAlphabet(allChars, 12)

// --------------------
export async function sendNotificationEmail (emailData) {
  // If this is a test email, don't send it.
  const dummyDomains = ['test.com', 'prueba.com']
  if (dummyDomains.includes(emailData.email.split('@')[1])) {
    return null
  }

  const { email: emailTo, name: nameTo, familyName: familyNameTo, subject: emailSubject, ...params } = emailData

  const subjectPrefix = process.env.NODE_ENV === 'production' ? '' : 'TEST - '

  try {
    const dataToSend = {
      subject: `${subjectPrefix}${emailSubject}`,
      sender: { name: 'Cartera de inversiones C.M', email: 'carteracm@carteracm.com' },
      replyTo: { name: 'Cartera de inversiones C.M', email: 'carteracm@carteracm.com' },
      to: [{ email: emailTo, name: nameTo }],
      params: { items: [{ ...params, name: nameTo, familyName: familyNameTo }] },
    }

    if (emailData.templateId) {
      dataToSend.templateId = emailData.templateId || config.brevo.template.notification
    } else {
      dataToSend.htmlContent = emailData.htmlContent
    }

    const { data } = await axios.post(config.brevo.endpoint,
      dataToSend,
      {
        headers: {
          'api-key': `${process.env.BREVO_API_KEY}`,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      })
    return data
  } catch (err) {
    console.error('  !! Error sending notification email')
    console.error('         status:', err.response?.status)
    console.error('     statusText:', err.response?.statusText, '\n')
    throw err
  }
}

// --------------------
export function generateStrongPassword () {
  let password = newPassword()
  // A bit of a brute force approach, but we're using it for the sake of code simplicity.
  while (!config.strongPassword.test(password)) {
    password = newPassword()
  }

  return password
}

// --------------------
async function minioEnsureBucket () {
  const exists = await minioClient.bucketExists(minioBucket)
  if (!exists) {
    const region = process.env.MINIO_REGION || 'eu-west-2'
    await minioClient.makeBucket(minioBucket, region)
    console.info(`MinIO bucket "${minioBucket}" created in region "${region}"`)
  }
}

// --------------------
export async function uploadFile (streamOrBuffer, folder, fileName, contentType) {
  await minioEnsureBucket()
  const objectName = `${folder}/${fileName}`
  // Without it MinIO serves `binary/octet-stream` + nosniff, and browsers will not render SVGs.
  const metaData = contentType ? { 'Content-Type': contentType } : {}
  const size = Buffer.isBuffer(streamOrBuffer) ? streamOrBuffer.length : undefined
  await minioClient.putObject(minioBucket, objectName, streamOrBuffer, size, metaData)
  const protocol = minioUseSSL ? 'https' : 'http'
  const secure_url = `${protocol}://${minioEndpoint}/${minioBucket}/${objectName}`
  return { secure_url, public_id: objectName }
}

// --------------------
export async function deleteFile (publicId) {
  await minioClient.removeObject(minioBucket, publicId)
}

// --------------------
export async function deleteResourcesByPrefix (prefix) {
  const objectsList = await new Promise((resolve, reject) => {
    const objects = []
    const stream = minioClient.listObjects(minioBucket, prefix, true)
    stream.on('data', (obj) => objects.push(obj.name))
    stream.on('end', () => resolve(objects))
    stream.on('error', reject)
  })
  if (objectsList.length > 0) {
    await minioClient.removeObjects(minioBucket, objectsList)
  }
}

// --------------------
export async function getPresignedUrl (publicId, expirySeconds = 3600) {
  if (!useMinIO) return null
  try {
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('MinIO presigned URL timed out')), 5000)
    )
    return await Promise.race([
      minioClient.presignedGetObject(minioBucket, publicId, expirySeconds),
      timeout,
    ])
  } catch (err) {
    console.error('getPresignedUrl error:', err.message)
    return null
  }
}

// --------------------
async function resolveFileUrl (file) {
  if (!file?.publicId) return file
  const presignedUrl = await getPresignedUrl(file.publicId)
  return presignedUrl ? { ...file, secureUrl: presignedUrl } : file
}

// Council files are private: replace stored URLs with short-lived presigned ones.
export async function resolveCouncilUrls (council) {
  if (!council) return council
  const resolved = { ...council }
  if (council.report?.file) resolved.report = { ...council.report, file: await resolveFileUrl(council.report.file) }
  if (council.agenda?.file) resolved.agenda = { ...council.agenda, file: await resolveFileUrl(council.agenda.file) }
  if (council.minutes?.file) resolved.minutes = { ...council.minutes, file: await resolveFileUrl(council.minutes.file) }
  if (council.docs?.length > 0) resolved.docs = await Promise.all(council.docs.map(resolveFileUrl))
  return resolved
}

// --------------------
// Investee logos are shown on the public website, so they are served without signature.
// Council files stay private (presigned URLs). `carteracm/` is the legacy folder of migrated logos.
// shortcut: replaces the whole bucket policy, merge with getBucketPolicy if another rule is ever added.
export async function allowPublicInvesteeLogos () {
  if (!useMinIO) return
  const policy = {
    Version: '2012-10-17',
    Statement: [{
      Effect: 'Allow',
      Principal: { AWS: ['*'] },
      Action: ['s3:GetObject'],
      Resource: [
        `arn:aws:s3:::${minioBucket}/carteracm/investees/*`,
        `arn:aws:s3:::${minioBucket}/${process.env.NODE_ENV}-carteracm/investees/*`,
      ],
    }],
  }
  try {
    await minioClient.setBucketPolicy(minioBucket, JSON.stringify(policy))
  } catch (err) {
    console.error('allowPublicInvesteeLogos error:', err.message)
  }
}

export function getPublicUrl (publicId) {
  if (!useMinIO) return null
  const path = publicId.split('/').map(encodeURIComponent).join('/')
  return `${minioUseSSL ? 'https' : 'http'}://${minioEndpoint}/${minioBucket}/${path}`
}

// --------------------
export function arraysOverlap (arr1, arr2) {
  return arr1.some((item) => arr2.includes(item))
}
