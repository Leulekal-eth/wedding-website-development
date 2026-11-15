'use client'

import { useState, type FormEvent, type ChangeEvent } from 'react'
import { Check, FileImage, UploadCloud } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } from '@/lib/wedding/constants'
import { weddingCopy, type WeddingLanguage } from '@/lib/wedding/translations'

function formatFileSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function WeddingMediaUpload({ language }: { language: WeddingLanguage }) {
  const copy = weddingCopy[language].media
  const [files, setFiles] = useState<File[]>([])
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function handleFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files ?? [])
    const supported = selected.filter((file) => ALLOWED_UPLOAD_TYPES.includes(file.type as typeof ALLOWED_UPLOAD_TYPES[number]) && file.size > 0 && file.size <= MAX_UPLOAD_BYTES)
    setFiles(supported)
    setError(selected.length === supported.length ? '' : copy.skipped)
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
      setMessage(`${copy.preparing} ${file.name}…`)
      try {
        const signResponse = await fetch('/api/uploads/sign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, mimeType: file.type, byteSize: file.size }),
        })
        const signed = await signResponse.json().catch(() => ({}))
        if (!signResponse.ok) throw new Error(signResponse.status === 403 ? copy.uploadUnavailable : copy.uploadError)

        const { error: uploadError } = await supabase.storage
          .from('wedding-media')
          .uploadToSignedUrl(signed.path, signed.token, file, { contentType: file.type, upsert: false })
        if (uploadError) throw new Error(copy.uploadError)

        const completeResponse = await fetch('/api/uploads/complete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uploadId: signed.uploadId }),
        })
        if (!completeResponse.ok) throw new Error(copy.uploadError)
        completed += 1
      } catch (uploadError) {
        setError(uploadError instanceof Error ? uploadError.message : copy.uploadError)
      }
    }

    setFiles([])
    setPending(false)
    if (completed) setMessage(`${completed} ${completed === 1 ? copy.receivedOne : copy.receivedMany}`)
  }

  return (
    <form className="media-upload-form" onSubmit={uploadSelectedFiles} lang={language}>
      <label className="media-file-picker">
        <FileImage size={18} aria-hidden="true" />
        <span>{copy.choose}</span>
        <small>{copy.formats}</small>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm,video/x-m4v"
          multiple
          onChange={handleFilesChange}
          disabled={pending}
          aria-label={copy.pickerLabel}
        />
      </label>

      {files.length > 0 && (
        <ul className="selected-files" aria-label={copy.selectedFiles}>
          {files.map((file, index) => <li key={`${file.name}-${file.size}-${index}`}>{file.name}<span>{formatFileSize(file.size)}</span></li>)}
        </ul>
      )}

      <button className="upload-submit" type="submit" disabled={!files.length || pending}>
        {message.includes(copy.receivedOne) || message.includes(copy.receivedMany) ? <Check size={15} aria-hidden="true" /> : <UploadCloud size={15} aria-hidden="true" />}
        {pending ? copy.uploading : files.length ? `${copy.upload} ${files.length} ${language === 'en' ? (files.length === 1 ? 'file' : 'files') : 'ፋይል'}` : copy.chooseFiles}
      </button>
      {error && <p className="upload-feedback upload-feedback-error" role="alert">{error}</p>}
      {message && <p className="upload-feedback" role="status">{message}</p>}
    </form>
  )
}
