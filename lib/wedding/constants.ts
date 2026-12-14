export const MAX_UPLOAD_BYTES = 40 * 1024 * 1024
export const UPLOAD_CHUNK_BYTES = 2 * 1024 * 1024
export const MAX_PHOTOS_PER_INVITATION = 3
export const UPLOAD_START = new Date('2027-01-12T00:00:00+03:00')
export const UPLOAD_DEADLINE = new Date('2027-01-18T23:59:59+03:00')
export const UPLOAD_DEADLINE_ISO = UPLOAD_DEADLINE.toISOString()

export const CEREMONY_PHOTO_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
] as const

export const ALLOWED_UPLOAD_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'video/mp4',
  'video/quicktime',
  'video/webm',
  'video/x-m4v',
] as const

export type InvitationState = 'missing' | 'active' | 'used' | 'revoked' | 'invalid' | 'unavailable'
export type UploadWindowState = 'upcoming' | 'open' | 'closed'

export function getUploadWindowState(now = Date.now()): UploadWindowState {
  if (now < UPLOAD_START.getTime()) return 'upcoming'
  if (now > UPLOAD_DEADLINE.getTime()) return 'closed'
  return 'open'
}

export function uploadsAreOpen(now = Date.now()) {
  return getUploadWindowState(now) === 'open'
}
