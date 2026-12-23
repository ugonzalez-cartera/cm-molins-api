'use strict'

import mongoose from 'mongoose'

import { sendNotificationEmail } from './utils.service.js'

const UsersMetadata = mongoose.model('UserMetadata')

// Built from config, never from the request `Origin` header: an attacker could point it to their own site.
export function newPasswordLink ({ email, country }, tokenPayload) {
  return `${process.env.BO_URL}/newpassword?email=${email}&key=${tokenPayload}&lang=${country || 'es'}`
}

// --------------------
export async function sendRequestResetPasswordEmail (userData, token) {
  try {
    // Only send the central part of the token (the payload).
    const tokenPayload = token.split('.')[1]

    const locale = userData.country || 'es'

    const emailData = {
      templateId: 1,
      name: userData.givenName.toUpperCase(),
      familyName: userData.familyName.toUpperCase(),
      email: userData.email,
      locale,
      subject: `Restablecer contraseña - ${userData.givenName} ${userData.familyName}`,
      body: 'Para poder restablecer tu contraseña, haz clic en el botón:',
      ctaLink: newPasswordLink(userData, tokenPayload),
      ctaText: 'Restablecer contraseña',
    }

    await sendNotificationEmail(emailData)
  } catch (err) {
    console.error(`  !! Could not send request reset password email to ${userData.email}`, err)
  }
}

export async function sendCreateUserEmail ({ userData, emailData, token }) {
  // Only send the central part of the token (the payload).
  const tokenPayload = token.split('.')[1]

  const locale = userData.country || 'es'

  try {
    const { verificationToken } = await UsersMetadata.findOne({ _id: userData._id }).select('+verificationToken').lean()
    if (!verificationToken) {
      console.error(' !! Verification token not found for:', userData.email)
      return
    }

    const emailTemplate = {
      templateId: 1,
      name: userData.givenName,
      familyName: userData.familyName,
      email: userData.email,
      locale,
      subject: emailData.subject,
      greeting: emailData.greeting,
      body: emailData.body,
      ctaLink: newPasswordLink(userData, tokenPayload),
      ctaText: emailData.ctaText,
    }

    await sendNotificationEmail(emailTemplate)

  } catch (err) {
    console.error(err)
  }
}
