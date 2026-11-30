import { useEffect, useState } from 'react'
import axios from 'axios'
import { Download } from 'lucide-react'
import { previewResume } from '../../api/resumes'
import { Button } from '../ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog'

export interface ResumePreview {
  id: number
  title: string
  file: string
}

async function previewErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const responseData: unknown = error.response?.data
    if (responseData instanceof Blob) {
      try {
        const body = JSON.parse(await responseData.text()) as { error?: unknown; detail?: unknown }
        if (typeof body.error === 'string') return body.error
        if (typeof body.detail === 'string') return body.detail
      } catch {
        return 'The preview could not be loaded. Download the original file to view it.'
      }
    }
    if (typeof responseData === 'object' && responseData !== null && 'error' in responseData) {
      const message = responseData.error
      if (typeof message === 'string') return message
    }
  }
  return 'The preview could not be loaded. Download the original file to view it.'
}

function DownloadPrompt({ resume, message }: { resume: Pick<ResumePreview, 'file' | 'title'>; message: string }) {
  return (
    <div className="grid content-center justify-items-center gap-3 p-6 text-center">
      <p className="m-0 max-w-md text-sm text-muted-foreground">{message}</p>
      <Button asChild className="mw-button mw-button-primary">
        <a download href={resume.file} rel="noreferrer" target="_blank">
          <Download aria-hidden="true" size={15} strokeWidth={1.5} />
          Download resume
        </a>
      </Button>
    </div>
  )
}

function PdfPreview({ id, file, title }: ResumePreview) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let objectUrl: string | null = null
    const controller = new AbortController()

    previewResume(id, controller.signal)
      .then((blob) => {
        if (blob.size === 0) throw new Error('The PDF file is empty')
        const nextObjectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
        if (active) {
          objectUrl = nextObjectUrl
          setPreviewUrl(nextObjectUrl)
        } else {
          URL.revokeObjectURL(nextObjectUrl)
        }
      })
      .catch(async (error: unknown) => {
        const message = await previewErrorMessage(error)
        if (active) setPreviewError(message)
      })

    return () => {
      active = false
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [id])

  if (previewUrl) {
    return (
      <iframe
        className="h-full min-h-0 w-full border-0 bg-muted"
        src={previewUrl}
        title={`Preview of ${title}`}
      />
    )
  }

  return (
    <DownloadPrompt
      message={previewError
        ? `${previewError} Download the original file to view it.`
        : 'Loading PDF preview…'}
      resume={{ file, title }}
    />
  )
}

export function ResumePreviewDialog({ resume, onClose }: { resume: ResumePreview | null; onClose: () => void }) {
  return (
    <Dialog onOpenChange={(open) => { if (!open) onClose() }} open={resume !== null}>
      {resume && (
        <DialogContent className="h-[92vh] max-h-[92vh] grid-rows-[auto_minmax(0,1fr)] overflow-hidden p-0 sm:max-w-6xl">
          <DialogHeader className="border-b border-border px-5 py-4 pr-12">
            <DialogTitle>Resume preview</DialogTitle>
            <DialogDescription className="truncate">{resume.title}</DialogDescription>
          </DialogHeader>
          <PdfPreview {...resume} key={resume.id} />
        </DialogContent>
      )}
    </Dialog>
  )
}
