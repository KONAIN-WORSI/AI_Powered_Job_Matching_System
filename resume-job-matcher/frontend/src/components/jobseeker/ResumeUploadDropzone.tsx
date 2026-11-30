import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { Check, FileUp, LoaderCircle, Sparkles } from 'lucide-react'
import { updateResume, uploadResumeWithProgress, type ResumeProcessingStage } from '../../api/resumes'
import { Button } from '../ui/button'

const processingSteps: { id: ResumeProcessingStage; label: string; detail: string }[] = [
  { id: 'upload', label: 'Upload file', detail: 'Sending your document' },
  { id: 'extract_text', label: 'Read resume', detail: 'Extracting document text' },
  { id: 'identify_skills', label: 'Identify skills', detail: 'Finding skills and experience' },
  { id: 'build_match_profile', label: 'Build match profile', detail: 'Preparing role matching' },
  { id: 'save_resume', label: 'Save resume', detail: 'Saving your processed file' },
]

function titleFromFilename(filename: string) {
  const extensionIndex = filename.lastIndexOf('.')
  return extensionIndex > 0 ? filename.slice(0, extensionIndex).trim() : filename.trim()
}

function uploadErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message
  return 'We couldn’t upload your resume right now. Please try again.'
}

export function ResumeUploadDropzone({ onUploaded }: { onUploaded: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [isPrimary, setIsPrimary] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadPercent, setUploadPercent] = useState(0)
  const [processingStage, setProcessingStage] = useState<ResumeProcessingStage>('upload')
  const [dragging, setDragging] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const activeStepIndex = processingSteps.findIndex((step) => step.id === processingStage)
  const activeStep = processingSteps[activeStepIndex]

  function chooseFile(nextFile?: File) {
    setMessage(null)
    if (!nextFile) return
    const extension = nextFile.name.split('.').pop()?.toLowerCase()
    if (extension !== 'pdf' && extension !== 'docx') {
      setFile(null)
      setMessage({ type: 'error', text: 'Choose a PDF or DOCX file.' })
      return
    }
    if (nextFile.size > 10 * 1024 * 1024) {
      setFile(null)
      setMessage({ type: 'error', text: 'The file must be 10 MB or smaller.' })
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
    setDragging(false)
    chooseFile(event.dataTransfer.files[0])
  }

  async function submitUpload() {
    if (!file) return
    setUploading(true)
    setUploadPercent(0)
    setProcessingStage('upload')
    setMessage(null)
    try {
      const uploaded = await uploadResumeWithProgress(file, isPrimary, setUploadPercent, setProcessingStage)
      let titleUpdated = true
      try {
        await updateResume(uploaded.payload.id, { title: titleFromFilename(file.name) })
      } catch {
        titleUpdated = false
      }
      setFile(null)
      onUploaded()
      setMessage(titleUpdated
        ? { type: 'success', text: 'Resume uploaded and titled from its filename.' }
        : { type: 'error', text: 'Resume uploaded, but its default title could not be saved. You can rename it below.' })
    } catch (error) {
      setMessage({ type: 'error', text: uploadErrorMessage(error) })
    } finally {
      setUploading(false)
    }
  }

  return (
    <section aria-labelledby="resume-upload-title" className="mw-section">
      <div className="mw-section-heading">
        <div>
          <p className="mw-section-kicker">Resume workspace</p>
          <h2 id="resume-upload-title">Upload a resume</h2>
        </div>
      </div>
      <p className="mw-section-description">PDF or DOCX, up to 10 MB. Your resume is analyzed after upload.</p>
      <div
        className={`mw-dropzone${dragging ? ' is-dragging' : ''}${uploading ? ' is-uploading' : ''}`}
        onDragEnter={(event) => { event.preventDefault(); setDragging(true) }}
        onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
        onDragLeave={(event) => { event.preventDefault(); setDragging(false) }}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          aria-label="Choose a PDF or DOCX resume"
          className="mw-file-input"
          disabled={uploading}
          onChange={onFileChange}
          type="file"
        />
        {uploading ? (
          <div aria-live="polite" className="mw-processing-loader" role="status">
            <div className="mw-processing-heading">
              <span className="mw-processing-mark"><Sparkles aria-hidden="true" size={17} strokeWidth={1.5} /></span>
              <span className="mw-processing-copy">
                <small>Resume analysis</small>
                <strong>{activeStep?.label ?? 'Resume processed'}</strong>
              </span>
              <LoaderCircle aria-hidden="true" className="mw-processing-spinner" size={18} strokeWidth={1.5} />
            </div>
            {processingStage === 'upload' && (
              <div className="mw-upload-progress">
                <div
                  aria-label="File upload progress"
                  aria-valuemax={100}
                  aria-valuemin={0}
                  aria-valuenow={uploadPercent}
                  className="mw-upload-progress-track"
                  role="progressbar"
                >
                  <span style={{ width: `${uploadPercent}%` }} />
                </div>
                <small>{uploadPercent}% uploaded · {file?.name}</small>
              </div>
            )}
            <ol className="mw-processing-steps">
              {processingSteps.map((step, index) => {
                const complete = processingStage === 'complete' || index < activeStepIndex
                const active = step.id === processingStage
                return (
                  <li aria-current={active ? 'step' : undefined} className={complete ? 'is-complete' : active ? 'is-active' : undefined} key={step.id}>
                    <span className="mw-processing-step-icon">
                      {complete ? <Check aria-hidden="true" size={13} strokeWidth={2} /> : active ? <LoaderCircle aria-hidden="true" className="mw-processing-spinner" size={13} /> : index + 1}
                    </span>
                    <span className="mw-processing-step-copy">
                      <strong>{step.label}</strong>
                      <small>{step.detail}</small>
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>
        ) : (
          <>
            <span className="mw-upload-icon"><FileUp aria-hidden="true" size={19} /></span>
            <strong>{file?.name ?? 'Drop your resume here'}</strong>
            <span>{file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB · Ready to upload` : 'PDF or DOCX · Maximum 10 MB'}</span>
            <Button className="mw-button mw-button-secondary" onClick={() => inputRef.current?.click()} type="button" variant="outline">Browse files</Button>
          </>
        )}
      </div>
      <label className="mw-primary-option">
        <input checked={isPrimary} disabled={uploading} onChange={(event) => setIsPrimary(event.target.checked)} type="checkbox" />
        <span><strong>Set as primary resume</strong><small>Use this resume as the main document on your profile.</small></span>
      </label>
      {message && <p className={message.type === 'error' ? 'mw-error' : 'mw-upload-status'} role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</p>}
      {file && !uploading && <div className="mw-upload-actions">
        <Button className="mw-button mw-button-primary" onClick={() => void submitUpload()} type="button">Upload resume</Button>
        <Button className="mw-button mw-button-quiet" onClick={() => setFile(null)} type="button" variant="ghost">Cancel</Button>
      </div>}
    </section>
  )
}
