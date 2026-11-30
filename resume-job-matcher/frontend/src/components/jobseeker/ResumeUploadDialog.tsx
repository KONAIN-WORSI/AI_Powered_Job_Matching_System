import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { FileUp } from 'lucide-react'
import { uploadResume } from '../../api/resumes'
import { Toast, type ToastMessage } from '../common/Toast'
import { Button } from '../ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog'
import { Input } from '../ui/input'

interface ResumeUploadDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onUploaded: () => void
}

export function ResumeUploadDialog({ open, onOpenChange, onUploaded }: ResumeUploadDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isPrimary, setIsPrimary] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState<ToastMessage | null>(null)

  function chooseFile(nextFile?: File) {
    setError('')
    if (!nextFile) return
    const extension = nextFile.name.split('.').pop()?.toLowerCase()
    if (extension !== 'pdf' && extension !== 'docx') {
      setFile(null)
      setError('Choose a PDF or DOCX file.')
      return
    }
    if (nextFile.size > 10 * 1024 * 1024) {
      setFile(null)
      setError('The file must be 10 MB or smaller.')
      return
    }
    setFile(nextFile)
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    chooseFile(event.target.files?.[0])
    event.target.value = ''
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(false)
    chooseFile(event.dataTransfer.files[0])
  }

  async function submitUpload() {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      await uploadResume(file, isPrimary)
      setToast({ type: 'success', text: 'Resume uploaded successfully.' })
      setFile(null)
      onUploaded()
      onOpenChange(false)
    } catch {
      setError('We couldn’t upload your resume. Please check the file and try again.')
    } finally {
      setUploading(false)
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && uploading) return
    if (!nextOpen) {
      setFile(null)
      setError('')
    }
    onOpenChange(nextOpen)
  }

  return (
    <>
      <Dialog onOpenChange={handleOpenChange} open={open}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Upload a resume</DialogTitle>
            <DialogDescription>Upload a PDF or DOCX file, up to 10 MB.</DialogDescription>
          </DialogHeader>
          <div
            className={`grid min-h-48 place-items-center border-2 border-dashed px-5 py-7 text-center transition-colors ${isDragging ? 'border-primary bg-accent/50' : 'border-border'}`}
            onDragEnter={(event) => { event.preventDefault(); setIsDragging(true) }}
            onDragOver={(event) => { event.preventDefault(); setIsDragging(true) }}
            onDragLeave={(event) => { event.preventDefault(); setIsDragging(false) }}
            onDrop={onDrop}
          >
            <div className="grid justify-items-center gap-2">
              <FileUp aria-hidden="true" className="size-6 text-primary" strokeWidth={1.5} />
              <p className="m-0 text-sm font-medium">{file?.name ?? 'Drop a file here or browse'}</p>
              <p className="m-0 text-xs text-muted-foreground">PDF or DOCX · 10 MB maximum</p>
              <Input
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                aria-label="Choose a PDF or DOCX resume"
                className="sr-only"
                disabled={uploading}
                onChange={onFileChange}
                ref={inputRef}
                type="file"
              />
              <Button disabled={uploading} onClick={() => inputRef.current?.click()} type="button" variant="outline">
                Browse files
              </Button>
            </div>
          </div>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input checked={isPrimary} className="mt-1 accent-primary" disabled={uploading} onChange={(event) => setIsPrimary(event.target.checked)} type="checkbox" />
            <span>
              <span className="block font-medium">Set as primary resume</span>
              <span className="text-xs text-muted-foreground">Use this resume as the main document on your profile.</span>
            </span>
          </label>
          {error && <p className="m-0 text-sm text-destructive" role="alert">{error}</p>}
          <DialogFooter>
            <Button disabled={!file || uploading} onClick={() => void submitUpload()} type="button">
              {uploading ? 'Uploading…' : 'Upload resume'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Toast message={toast} onClose={() => setToast(null)} />
    </>
  )
}
