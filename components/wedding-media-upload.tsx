'use client'

import { useState, type FormEvent, type ChangeEvent } from 'react'
import { Check, FileImage, UploadCloud } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } from '@/lib/wedding/constants'

function formatFileSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function WeddingMediaUpload() {
  const [files, setFiles] = useState<File[]>([])
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function handleFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files ?? [])
    const supported = selected.filter((file) => ALLOWED_UPLOAD_TYPES.includes(file.type as typeof ALLOWED_UPLOAD_TYPES[number]) && file.size > 0 && file.size <= MAX_UPLOAD_BYTES)
    setFiles(supported)
    setError(selected.length === supported.length ? '' : 'Some files were skipped. Use a supported image or video up to 40 MB each.')
    setMessage('')
    event.currentTarget.value = ''
  }

  async function uploadSelectedFiles(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!files.length || pending) return

    setPending(true)
    setError('')
    let completed = 0
    const supabase = createClient()

    for (const file of files) {
      setMessage(`Preparing ${file.name}…`)
      try {
        const signResponse = await fetch('/api/uploads/sign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, mimeType: file.type, byteSize: file.size }),
        })
        const signed = await signResponse.json().catch(() => ({}))
        if (!signResponse.ok) throw new Error(signed.error ?? 'A secure upload could not be prepared.')

        const { error: uploadError } = await supabase.storage
          .from('wedding-media')
          .uploadToSignedUrl(signed.path, signed.token, file, { contentType: file.type, upsert: false })
        if (uploadError) throw new Error('This file could not be uploaded. Please try again.')

        const completeResponse = await fetch('/api/uploads/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uploadId: signed.uploadId }),
        })
        const completedUpload = await completeResponse.json().catch(() => ({}))
        if (!completeResponse.ok) throw new Error(completedUpload.error ?? 'The uploaded file could not be finalized.')
        completed += 1
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : 'This file could not be uploaded.')
      }
    }

    setFiles([])
    setPending(false)
    setMessage(completed ? `${completed} ${completed === 1 ? 'file' : 'files'} securely received.` : '')
  }

  return (
    <form className="media-upload-form" onSubmit={uploadSelectedFiles}>
      <label className="media-file-picker">
        <FileImage size={18} aria-hidden="true" />
        <span>Choose photos or videos</span>
        <small>JPG, PNG, WebP, HEIC, MP4, MOV · up to 40 MB each</small>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm,video/x-m4v"
          multiple
          onChange={handleFilesChange}
          disabled={pending}
          aria-label="Choose wedding photos and videos"
        />
      </label>

      {files.length > 0 && (
        <ul className="selected-files" aria-label="Selected files">
          {files.map((file, index) => <li key={`${file.name}-${file.size}-${index}`}>{file.name}<span>{formatFileSize(file.size)}</span></li>)}
        </ul>
      )}

      <button className="upload-submit" type="submit" disabled={!files.length || pending}>
        {message.includes('securely received') ? <Check size={15} aria-hidden="true" /> : <UploadCloud size={15} aria-hidden="true" />}
        {pending ? 'Uploading securely…' : files.length ? `Upload ${files.length} ${files.length === 1 ? 'file' : 'files'}` : 'Choose files to upload'}
      </button>
      {error && <p className="upload-feedback upload-feedback-error" role="alert">{error}</p>}
      {message && <p className="upload-feedback" role="status">{message}</p>}
    </form>
  )
}
