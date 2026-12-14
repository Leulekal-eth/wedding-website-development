import 'server-only'

const KNOWN_ERROR_CODES = ['invitation_unavailable', 'duplicate', 'invalid_input', 'unauthorized', 'upload_limit_reached', 'upload_not_found'] as const

export type GuestSheetErrorCode = (typeof KNOWN_ERROR_CODES)[number] | 'unavailable'

export class GuestSheetError extends Error {
  readonly code: GuestSheetErrorCode

  constructor(code: GuestSheetErrorCode) {
    super(code)
    this.code = code
  }
}

export type GuestSheetSnapshot = {
  invitations: unknown[]
  publicSubmissions: unknown[]
  uploads: unknown[]
}

function toErrorCode(value: unknown): GuestSheetErrorCode {
  return KNOWN_ERROR_CODES.find((code) => code === value) ?? 'unavailable'
}

export async function callGuestSheet<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const url = process.env.GOOGLE_APPS_SCRIPT_URL
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET
  if (!url || !secret) throw new GuestSheetError('unavailable')

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, action, secret }),
      cache: 'no-store',
    })
  } catch {
    throw new GuestSheetError('unavailable')
  }

  const result = (await response.json().catch(() => null)) as { ok?: boolean; data?: T; error?: string } | null
  if (!response.ok || !result?.ok) throw new GuestSheetError(toErrorCode(result?.error))
  return result.data as T
}
