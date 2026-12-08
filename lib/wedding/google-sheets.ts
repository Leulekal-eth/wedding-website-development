import 'server-only'

import { createSign } from 'node:crypto'

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets'
const DEFAULT_RANGE = 'RSVP!A:F'

type RSVPSheetEntry = {
  guestNames: string[]
  reply: 'accept' | 'decline'
  declineReason: string
}

function base64UrlJson(value: unknown) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

async function getServiceAccountAccessToken(clientEmail: string, privateKey: string) {
  const issuedAt = Math.floor(Date.now() / 1000)
  const unsignedToken = [
    base64UrlJson({ alg: 'RS256', typ: 'JWT' }),
    base64UrlJson({
      iss: clientEmail,
      scope: SHEETS_SCOPE,
      aud: TOKEN_URL,
      iat: issuedAt,
      exp: issuedAt + 3600,
    }),
  ].join('.')
  const signature = createSign('RSA-SHA256').update(unsignedToken).sign(privateKey).toString('base64url')

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsignedToken}.${signature}`,
    }),
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`Google token request failed with status ${response.status}`)

  const { access_token } = (await response.json()) as { access_token: string }
  return access_token
}

function readSheetConfig() {
  const spreadsheetId = process.env.GOOGLE_SHEET_ID
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  if (!spreadsheetId || !clientEmail || !privateKey) return null

  return {
    spreadsheetId,
    clientEmail,
    privateKey,
    range: process.env.GOOGLE_SHEET_RANGE || DEFAULT_RANGE,
  }
}

function toSheetRow({ guestNames, reply, declineReason }: RSVPSheetEntry) {
  const attending = reply === 'accept'
  return [
    new Date().toISOString(),
    guestNames.join(', '),
    attending ? 'Attending' : 'Declined',
    attending ? guestNames.length : 0,
    attending ? '' : declineReason,
    'Website',
  ]
}

export async function syncRSVPToSheet(entry: RSVPSheetEntry) {
  const config = readSheetConfig()
  if (!config) {
    console.error('[v0] Google Sheet RSVP sync skipped: GOOGLE_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, or GOOGLE_PRIVATE_KEY is missing')
    return
  }

  try {
    const accessToken = await getServiceAccountAccessToken(config.clientEmail, config.privateKey)
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.spreadsheetId)}/values/${encodeURIComponent(config.range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [toSheetRow(entry)] }),
      cache: 'no-store',
    })
    if (!response.ok) console.error(`[v0] Google Sheet RSVP append failed with status ${response.status}`)
  } catch (error) {
    console.error('[v0] Google Sheet RSVP sync error:', error instanceof Error ? error.message : 'unknown error')
  }
}
