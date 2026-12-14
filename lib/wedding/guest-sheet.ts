import 'server-only'

const KNOWN_ERROR_CODES = ['invitation_unavailable', 'duplicate', 'invalid_input', 'unauthorized', 'busy', 'upload_limit_reached', 'upload_not_found'] as const
const REQUEST_TIMEOUT_MS = 25_000

export type GuestSheetErrorCode = (typeof KNOWN_ERROR_CODES)[number] | 'unavailable' | 'misconfigured'

export class GuestSheetError extends Error {
  readonly code: GuestSheetErrorCode
  readonly detail?: string

  constructor(code: GuestSheetErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code)
    this.name = 'GuestSheetError'
    this.code = code
    this.detail = detail
  }
}

export type GuestSheetSnapshot = {
  invitations: unknown[]
  publicSubmissions: unknown[]
  uploads: unknown[]
}

type GuestSheetEnvelope<T> = { ok?: boolean; data?: T; error?: string; detail?: string }

function toErrorCode(value: unknown): GuestSheetErrorCode {
  return KNOWN_ERROR_CODES.find((code) => code === value) ?? 'unavailable'
}

function snippet(text: string, max = 500) {
  return text.replace(/\s+/g, ' ').slice(0, max)
}

/** Validates GOOGLE_APPS_SCRIPT_URL so a /dev or editor URL fails loudly instead of returning a login page. */
function resolveConfig() {
  const url = process.env.GOOGLE_APPS_SCRIPT_URL?.trim()
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET?.trim()
  if (!url) throw new GuestSheetError('misconfigured', 'GOOGLE_APPS_SCRIPT_URL is not set')
  if (!secret) throw new GuestSheetError('misconfigured', 'GOOGLE_APPS_SCRIPT_SECRET is not set')

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new GuestSheetError('misconfigured', 'GOOGLE_APPS_SCRIPT_URL is not a valid URL')
  }
  if (!/\/exec$/.test(parsed.pathname)) {
    throw new GuestSheetError('misconfigured', `GOOGLE_APPS_SCRIPT_URL must be the deployed web-app URL ending in /exec (got ${parsed.pathname})`)
  }
  return { url: parsed.toString(), secret }
}

/**
 * Calls the Apps Script web app from the server. Browsers never talk to Apps Script directly,
 * so there is no CORS involved; text/plain is still used so Apps Script receives the raw JSON
 * in e.postData.contents.
 */
export async function callGuestSheet<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  let config: ReturnType<typeof resolveConfig>
  try {
    config = resolveConfig()
  } catch (error) {
    console.error(`[guest-sheet] ${action} not attempted:`, (error as Error).message)
    throw error
  }

  let response: Response
  try {
    response = await fetch(config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, action, secret: config.secret }),
      redirect: 'follow',
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    console.error(`[guest-sheet] ${action} network error:`, error)
    throw new GuestSheetError('unavailable', `network: ${(error as Error)?.message ?? 'unknown'}`)
  }

  const rawText = await response.text().catch(() => '')
  const contentType = response.headers.get('content-type') ?? ''

  let result: GuestSheetEnvelope<T> | null = null
  if (rawText.trim().startsWith('{')) {
    try {
      result = JSON.parse(rawText) as GuestSheetEnvelope<T>
    } catch {
      result = null
    }
  }

  if (!result) {
    // Typical causes: deployment access not "Anyone" (Google sign-in page), stale/deleted deployment,
    // or a script crash before respond() (Google HTML error page).
    const looksLikeHtml = /<html|<!doctype/i.test(rawText)
    const detail = looksLikeHtml
      ? 'Apps Script returned an HTML page instead of JSON (check deployment: Execute as Me, Who has access: Anyone, New version deployed)'
      : 'Apps Script returned a non-JSON response'
    console.error(`[guest-sheet] ${action} bad response: HTTP ${response.status} ${response.statusText} url=${response.url} content-type=${contentType} body=${snippet(rawText)}`)
    throw new GuestSheetError('unavailable', `${detail} (HTTP ${response.status})`)
  }

  if (!response.ok || result.ok !== true) {
    const code = toErrorCode(result.error)
    const level = code === 'duplicate' || code === 'invalid_input' || code === 'invitation_unavailable' ? 'warn' : 'error'
    console[level](`[guest-sheet] ${action} failed: HTTP ${response.status} error=${result.error ?? 'none'} detail=${result.detail ?? 'none'} body=${snippet(rawText)}`)
    throw new GuestSheetError(code, result.detail ?? result.error)
  }

  return (result.data ?? null) as T
}
