'use client'

import { useState, type FormEvent, type ChangeEvent } from 'react'
import { Check, FileImage, UploadCloud } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CEREMONY_PHOTO_TYPES, MAX_PHOTOS_PER_INVITATION, MAX_UPLOAD_BYTES } from '@/lib/wedding/constants'

function formatFileSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function WeddingMediaUpload({ disabled = false }: { disabled?: boolean }) {
  const [files, setFiles] = useState<File[]>([])
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function handleFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files ?? [])
    if (selected.length > MAX_PHOTOS_PER_INVITATION) {
      setFiles([])
      setError(`Choose no more than ${MAX_PHOTOS_PER_INVITATION} files at a time.`)
      setMessage('')
      event.currentTarget.value = ''
      return
    }

    const supported = selected.filter((file) => CEREMONY_PHOTO_TYPES.includes(file.type as typeof CEREMONY_PHOTO_TYPES[number]) && file.size > 0 && file.size <= MAX_UPLOAD_BYTES)
    setFiles(supported)
    setError(selected.length === supported.length ? '' : 'Some files were skipped. Choose JPG, PNG, WebP, HEIC, or HEIF photos up to 40 MB each.')
    setMessage('')
    event.currentTarget.value = ''
  }

  async function uploadSelectedFiles(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!files.length || pending) return

    setPending(true)
    setError('')
    let completed = 0
    const failures: string[] = []
    const supabase = createClient()

    for (const file of files) {
      let uploadId: string | null = null
      let finalized = false
      setMessage(`Preparing ${file.name}…`)
      try {
        const signResponse = await fetch('/api/uploads/sign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, mimeType: file.type, byteSize: file.size }),
        })
        const signed = await signResponse.json().catch(() => ({}))
        if (!signResponse.ok) throw new Error(signed.error ?? 'A secure upload could not be prepared.')
        if (typeof signed.uploadId !== 'string' || typeof signed.path !== 'string' || typeof signed.token !== 'string') {
          throw new Error('A secure upload could not be prepared.')
        }
        uploadId = signed.uploadId

        const { error: uploadError } = await supabase.storage
          .from('wedding-media')
          .uploadToSignedUrl(signed.path, signed.token, file, { contentType: file.type, upsert: false })
        if (uploadError) throw new Error('This photo could not be uploaded. Please try again.')

        const completeResponse = await fetch('/api/uploads/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uploadId }),
        })
        const completedUpload = await completeResponse.json().catch(() => ({}))
        if (!completeResponse.ok) throw new Error(completedUpload.error ?? 'The uploaded photo could not be finalized.')
        finalized = true
        completed += 1
      } catch (uploadError) {
        let failure = uploadError instanceof Error ? uploadError.message : 'This photo could not be uploaded.'
        if (uploadId && !finalized) {
          try {
            const cancelResponse = await fetch('/api/uploads/cancel', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ uploadId }),
            })
            if (!cancelResponse.ok) failure += ' Its reserved photo slot could not be released.'
          } catch {
            failure += ' Its reserved photo slot could not be released.'
          }
        }
        failures.push(`${file.name}: ${failure}`)
      }
    }

    setFiles([])
    setPending(false)
    setError(failures.join(' '))
    setMessage(completed ? `${completed} ${completed === 1 ? 'file' : 'files'} securely received.` : '')
  }

  return (
    <form className="media-upload-form" onSubmit={uploadSelectedFiles}>
      <label className="media-file-picker">
        <FileImage size={18} aria-hidden="true" />
        <span>Choose memory photos</span>
        <small>Up to 3 photos · JPG, PNG, WebP, HEIC, or HEIF · 40 MB each</small>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          multiple
          onChange={handleFilesChange}
          disabled={disabled || pending}
          aria-label="Choose up to 3 ceremony photos"
        />
      </label>

      {files.length > 0 && (
        <ul className="selected-files" aria-label="Selected files">
          {files.map((file, index) => <li key={`${file.name}-${file.size}-${index}`}>{file.name}<span>{formatFileSize(file.size)}</span></li>)}
        </ul>
      )}

      <button className="upload-submit" type="submit" disabled={!files.length || pending || disabled}>
        {message.includes('securely received') ? <Check size={15} aria-hidden="true" /> : <UploadCloud size={15} aria-hidden="true" />}
        {pending ? 'Uploading securely…' : files.length ? `Upload ${files.length} ${files.length === 1 ? 'photo' : 'photos'}` : 'Choose photos to upload'}
      </button>
      {error && <p className="upload-feedback upload-feedback-error" role="alert">{error}</p>}
      {message && <p className="upload-feedback" role="status">{message}</p>}
    </form>
  )
}
