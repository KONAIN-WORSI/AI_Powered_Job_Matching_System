import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import axios from 'axios'
import { ArrowRight, Check, FileText, Sparkles, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { uploadResume } from '../../api/resumes'
import { useMatches } from '../../hooks/useMatches'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { JobSeekerLayout } from './JobSeekerLayout'
import './jobseeker.css'

interface UploadedResume {
  filename: string
  fileSize: number
  fileType: string
  skills: string[]
  uploadedAt: string
  isPrimary: boolean
}

function readLastUpload(key: string): UploadedResume | null {
  try {
    const stored = sessionStorage.getItem(key)
    if (!stored) return null
    const value: unknown = JSON.parse(stored)
    if (typeof value !== 'object' || value === null) return null
    const resume = value as Partial<UploadedResume>
    return typeof resume.filename === 'string'
      && typeof resume.fileSize === 'number'
      && typeof resume.fileType === 'string'
      && Array.isArray(resume.skills)
      && resume.skills.every((skill) => typeof skill === 'string')
      && typeof resume.uploadedAt === 'string'
      && Number.isFinite(new Date(resume.uploadedAt).getTime())
      && typeof resume.isPrimary === 'boolean'
      ? resume as UploadedResume
      : null
  } catch {
    return null
  }
}

function uploadErrorMessage(error: unknown) {
  if (axios.isAxiosError(error) && error.response?.status === 400) {
    return 'We couldn’t read this file. Check that it opens correctly, then try another.'
  }
  return 'We couldn’t process your resume right now. Please try again.'
}

export default function Dashboard({ view = 'dashboard' }: { view?: 'dashboard' | 'resume' }) {
  const resumePage = view === 'resume'
  const email = localStorage.getItem('user_email') ?? ''
  const lastUploadKey = `matchwise:last-uploaded-resume:${email.toLowerCase()}`
  const { matches, error: matchesError, loading: matchesLoading, refetch } = useMatches(!resumePage)
  const fileInput = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isPrimary, setIsPrimary] = useState(true)
  const [uploadedResume, setUploadedResume] = useState<UploadedResume | null>(() => readLastUpload(lastUploadKey))
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [dragging, setDragging] = useState(false)
  const strongestMatch = matches.reduce((best, item) => Math.max(best, item.score), 0)

  function chooseFile(file?: File) {
    setUploadError('')
    if (!file) return
    const extension = file.name.split('.').pop()?.toLowerCase()
    if (extension !== 'pdf' && extension !== 'docx') {
      setSelectedFile(null)
      setUploadError('Choose a PDF or DOCX file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null)
      setUploadError('The file must be 10 MB or smaller.')
      return
    }
    setSelectedFile(file)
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

  async function onUpload() {
    if (!selectedFile) return
    setUploading(true)
    setUploadError('')
    try {
      const response = await uploadResume(selectedFile, isPrimary)
      const result = {
        filename: selectedFile.name,
        fileSize: selectedFile.size,
        fileType: selectedFile.name.split('.').pop()?.toUpperCase() ?? 'FILE',
        skills: response.payload.extracted_skills,
        uploadedAt: response.payload.created_at,
        isPrimary: response.payload.is_primary,
      }
      setUploadedResume(result)
      try { sessionStorage.setItem(lastUploadKey, JSON.stringify(result)) } catch { /* Keep the confirmed result in memory if storage is unavailable. */ }
      setSelectedFile(null)
      if (!resumePage) refetch()
    } catch (error) {
      setUploadError(uploadErrorMessage(error))
    } finally {
      setUploading(false)
    }
  }

  const uploadedDate = uploadedResume
    ? new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(uploadedResume.uploadedAt))
    : ''

  return (
    <JobSeekerLayout page={resumePage ? 'resume' : 'dashboard'}>
      <div className="mw-page-heading">
        <div>
          <p className="mw-eyebrow">{resumePage ? 'Your profile' : 'Job seeker workspace'}</p>
          <h1>{resumePage ? 'My resume' : email ? `Welcome back` : 'Your next opportunity starts here'}</h1>
          <p>{resumePage ? 'Upload a resume to build your skill profile and get more relevant matches.' : 'Review your resume intelligence and explore roles aligned with your profile.'}</p>
        </div>
        {email && !resumePage && <span className="mw-greeting-email">{email}</span>}
      </div>

      {!resumePage && <section aria-label="Matching overview" className="mw-metrics">
        <article className="mw-metric"><span>Available matches</span><strong aria-live="polite">{matchesLoading ? '…' : matchesError ? '—' : matches.length}</strong><small>{matchesError ? 'Matching service unavailable' : 'Roles ranked against your profile'}</small></article>
        <article className="mw-metric"><span>Top similarity</span><strong aria-live="polite">{matchesLoading ? '…' : matchesError ? '—' : matches.length ? `${strongestMatch}%` : '—'}</strong><small>{matchesError ? 'Try loading matches again' : 'Similarity score, not hiring odds'}</small></article>
        <article className="mw-metric"><span>Resume skills</span><strong>{uploadedResume ? uploadedResume.skills.length : '—'}</strong><small>{uploadedResume ? 'Extracted from your latest upload' : 'Upload a resume to see extracted skills'}</small></article>
      </section>}

      <div className="mw-dashboard-grid">
        <section className="mw-section mw-resume-section" aria-labelledby="resume-title">
          <div className="mw-section-heading">
            <div><p className="mw-section-kicker">{resumePage ? 'Resume workspace' : 'Start with your profile'}</p><h2 id="resume-title">{resumePage ? 'Upload your resume' : 'Your resume'}</h2></div>
            {uploadedResume && <Badge variant="outline" className="mw-primary-badge"><Check aria-hidden="true" size={13} />{uploadedResume.isPrimary ? 'Primary resume' : 'Resume analyzed'}</Badge>}
          </div>
          <p className="mw-section-description">PDF or DOCX, up to 10 MB. Matchwise extracts skills as soon as the upload is processed.</p>

          <div
            className={`mw-dropzone${dragging ? ' is-dragging' : ''}${uploading ? ' is-uploading' : ''}`}
            onDragEnter={(event) => { event.preventDefault(); setDragging(true) }}
            onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
            onDragLeave={(event) => { event.preventDefault(); setDragging(false) }}
            onDrop={onDrop}
          >
            <input
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="mw-file-input"
              disabled={uploading}
              id="resume-file"
              aria-label="Choose a PDF or DOCX resume"
              onChange={onFileChange}
              ref={fileInput}
              type="file"
            />
            <span className="mw-upload-icon"><Upload aria-hidden="true" size={19} /></span>
            <strong>{selectedFile?.name ?? (uploadedResume ? 'Choose a new resume to replace this upload' : 'Drop your resume here')}</strong>
            <span>{selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Ready to upload` : 'PDF or DOCX · Maximum 10 MB'}</span>
            {uploading ? <span className="mw-upload-status" role="status">Uploading and analyzing your resume…</span> : (
              <Button className="mw-button mw-button-secondary" disabled={uploading} onClick={() => fileInput.current?.click()} type="button">{uploadedResume ? 'Choose another file' : 'Browse files'}</Button>
            )}
          </div>
          <label className="mw-primary-option">
            <input checked={isPrimary} disabled={uploading} onChange={(event) => setIsPrimary(event.target.checked)} type="checkbox" />
            <span><strong>Set as my primary resume</strong><small>This makes the upload your main profile for matching.</small></span>
          </label>
          {uploadError && <p className="mw-error" role="alert">{uploadError}</p>}
          {selectedFile && !uploading && <div className="mw-upload-actions">
            <Button className="mw-button mw-button-primary" onClick={() => void onUpload()} type="button">Upload and analyze</Button>
            <Button className="mw-button mw-button-quiet" onClick={() => setSelectedFile(null)} type="button" variant="ghost">Cancel</Button>
          </div>}
          {uploadedResume && <div className="mw-uploaded-file">
            <span className="mw-file-icon"><FileText aria-hidden="true" size={18} /></span>
            <span className="mw-uploaded-copy"><strong>{uploadedResume.filename}</strong><small>{uploadedResume.fileType} · {(uploadedResume.fileSize / (1024 * 1024)).toFixed(2)} MB · {uploadedResume.skills.length} skills · Uploaded {uploadedDate}</small></span>
            <Check aria-label="Analysis complete" className="mw-complete-icon" size={18} />
          </div>}
        </section>

        <div className="mw-side-sections">
          <section className="mw-section mw-skills-section" aria-labelledby="skills-title">
            <div className="mw-section-heading"><div><p className="mw-section-kicker">Resume intelligence</p><h2 id="skills-title">Skills identified</h2></div><Sparkles aria-hidden="true" className="mw-heading-icon" size={18} /></div>
            {uploadedResume?.skills.length ? <>
              <p className="mw-section-description">Skills extracted from {uploadedResume.filename}</p>
              <div className="mw-skill-list">{uploadedResume.skills.slice(0, 12).map((skill) => <span className="mw-skill" key={skill}>{skill}</span>)}</div>
              {uploadedResume.skills.length > 12 && <p className="mw-subtle">Showing 12 of {uploadedResume.skills.length} extracted skills.</p>}
            </> : <div className="mw-inline-empty"><span className="mw-empty-mark"><Sparkles aria-hidden="true" size={16} /></span><p>Upload a resume to see the skills Matchwise can extract.</p></div>}
          </section>

          {!resumePage && <section className="mw-section mw-matches-section" aria-labelledby="recommended-title">
            <div className="mw-section-heading"><div><p className="mw-section-kicker">Explore opportunities</p><h2 id="recommended-title">Recommended matches</h2></div><Link className="mw-text-link" to="/jobs">All matches <ArrowRight aria-hidden="true" size={14} /></Link></div>
            {matchesLoading ? <div className="mw-match-skeleton" role="status" aria-label="Loading recommended matches"><span /><span /></div> : matchesError ? <div className="mw-inline-empty"><p>We couldn’t load matches right now.</p><Button className="mw-button mw-button-quiet" onClick={refetch} type="button" variant="ghost">Try again</Button></div> : matches.length ? <div className="mw-recommendations">{matches.slice(0, 3).map(({ id, score, job }) => <Link className="mw-recommendation" key={id} to={`/jobs/${id}`}><span className="mw-recommendation-copy"><strong>{job.title}</strong><small>{job.company} · {job.location}</small></span><Badge className="mw-score-badge" variant="outline">{score}%</Badge></Link>)}</div> : <div className="mw-inline-empty"><p>No recommendations are available right now. Keep your resume current and check back later.</p></div>}
          </section>}
        </div>
      </div>
      <p className="mw-privacy-note">Your resume is private and used to build your job matching profile.</p>
    </JobSeekerLayout>
  )
}
