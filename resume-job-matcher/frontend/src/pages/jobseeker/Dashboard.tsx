import { useEffect, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, CalendarDays, Eye, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getDashboard, type DashboardData } from '../../api/jobSeeker'
import { ResumePreviewDialog, type ResumePreview } from '../../components/jobseeker/ResumePreviewDialog'
import { Button } from '../../components/ui/button'
import { useMatches } from '../../hooks/useMatches'
import { JobSeekerLayout } from './JobSeekerLayout'
import './jobseeker.css'

function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

export default function Dashboard() {
  const { matches, error: matchesError, loading: matchesLoading, refetch } = useMatches()
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState(false)
  const [previewResume, setPreviewResume] = useState<ResumePreview | null>(null)
  const strongestMatch = matches.reduce((best, item) => Math.max(best, item.score), 0)
  const primaryResume = dashboard?.primary_resume

  useEffect(() => {
    let active = true
    getDashboard()
      .then((data) => {
        if (active) setDashboard(data)
      })
      .catch(() => {
        if (active) setDashboardError(true)
      })
      .finally(() => {
        if (active) setDashboardLoading(false)
      })
    return () => { active = false }
  }, [])

  function retryDashboard() {
    setDashboardLoading(true)
    setDashboardError(false)
    getDashboard()
      .then(setDashboard)
      .catch(() => setDashboardError(true))
      .finally(() => setDashboardLoading(false))
  }

  return (
    <JobSeekerLayout page="dashboard">
      <div className="mw-page-heading">
        <div>
          <p className="mw-eyebrow">Job seeker workspace</p>
          <h1>{dashboard?.full_name ? `Welcome back, ${dashboard.full_name}` : 'Your next opportunity starts here'}</h1>
          <p>Review your profile and explore roles aligned with your experience.</p>
        </div>
      </div>

      <section aria-label="Matching overview" className="mw-metrics">
        <article className="mw-metric">
          <span>Available matches</span>
          <strong aria-live="polite">{matchesLoading ? '…' : matchesError ? '—' : matches.length}</strong>
          <small>Roles ranked against your profile</small>
        </article>
        <article className="mw-metric">
          <span>Top similarity</span>
          <strong aria-live="polite">{matchesLoading ? '…' : matchesError || matches.length === 0 ? '—' : `${strongestMatch}%`}</strong>
          <small>Similarity score, not hiring odds</small>
        </article>
        <article className="mw-metric">
          <span>Primary resume skills</span>
          <strong aria-live="polite">{dashboardLoading ? '…' : dashboardError ? '—' : primaryResume?.extracted_skills.length ?? 0}</strong>
          <small>{primaryResume ? 'Extracted from your primary resume' : 'Set a primary resume to see extracted skills'}</small>
        </article>
      </section>

      <div className="mw-dashboard-grid">
        <section aria-labelledby="active-resume-title" className="mw-section">
          <div className="mw-section-heading">
            <div>
              <p className="mw-section-kicker">Your account</p>
              <h2 id="active-resume-title">Active Resume &amp; Profile</h2>
            </div>
          </div>
          {dashboardLoading ? (
            <div aria-label="Loading active resume" className="mw-match-skeleton" role="status"><span /><span /></div>
          ) : dashboardError ? (
            <div className="mw-inline-empty" role="alert">
              <p>We couldn’t load your active resume.</p>
              <Button className="mw-button mw-button-quiet" onClick={retryDashboard} type="button" variant="ghost">Try again</Button>
            </div>
          ) : primaryResume ? (
            <>
              <div className="mw-uploaded-file">
                <span className="mw-file-icon"><FileText aria-hidden="true" size={18} /></span>
                <span className="mw-uploaded-copy">
                  <strong>{primaryResume.title}</strong>
                  <small>Primary resume</small>
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 border-y border-border py-3">
                <div>
                  <p className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays aria-hidden="true" size={13} />Uploaded</p>
                  <p className="m-0 text-sm font-medium">{formatDate(primaryResume.created_at)}</p>
                </div>
                <div className="border-l border-border pl-4">
                  <p className="mb-1 text-xs text-muted-foreground">Extracted skills</p>
                  <p className="m-0 text-sm font-medium tabular-nums">{primaryResume.extracted_skills.length}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button className="mw-button mw-button-secondary" onClick={() => setPreviewResume(primaryResume)} type="button">
                  <Eye aria-hidden="true" size={15} strokeWidth={1.5} /> Preview resume
                </Button>
                <Button asChild className="mw-button mw-button-primary">
                  <Link to="/resume">Manage resume <ArrowRight aria-hidden="true" size={15} /></Link>
                </Button>
                <Button asChild className="mw-button mw-button-secondary">
                  <Link to="/profile">Edit profile</Link>
                </Button>
              </div>
            </>
          ) : (
            <div className="mw-inline-empty">
              <p>No primary resume has been selected yet.</p>
              <Button asChild className="mw-button mw-button-primary">
                <Link to="/resume">Add a resume <ArrowRight aria-hidden="true" size={15} /></Link>
              </Button>
              <Button asChild className="mw-button mw-button-secondary">
                <Link to="/profile">View profile</Link>
              </Button>
            </div>
          )}
        </section>

        <section aria-labelledby="recommended-title" className="mw-section">
          <div className="mw-section-heading">
            <div>
              <p className="mw-section-kicker">Explore opportunities</p>
              <h2 id="recommended-title">Recommended matches</h2>
            </div>
            {!matchesLoading && !matchesError && <Link className="mw-text-link" to="/jobs">All matches <ArrowRight aria-hidden="true" size={14} /></Link>}
          </div>
          {matchesLoading ? (
            <div className="mw-match-skeleton" role="status" aria-label="Loading recommended matches"><span /><span /></div>
          ) : matchesError ? (
            <div className="mw-inline-empty" role="alert">
              <p>Recommendations are unavailable right now.</p>
              <Button className="mw-button mw-button-quiet" onClick={refetch} type="button" variant="ghost">Retry recommendations</Button>
            </div>
          ) : matches.length ? (
            <div className="mw-recommendations">
              {matches.slice(0, 3).map(({ id, score, job }) => (
                <Link className="mw-recommendation" key={id} to={`/jobs/${id}`}>
                  <span className="mw-recommendation-copy">
                    <strong>{job.title}</strong>
                    <small>{job.company} · {job.location}</small>
                  </span>
                  <span className="mw-score-badge">{score}%</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mw-inline-empty">
              <BriefcaseBusiness aria-hidden="true" size={18} />
              <p>No recommendations are available right now. Keep your resume current and check back later.</p>
            </div>
          )}
        </section>
      </div>
      <ResumePreviewDialog onClose={() => setPreviewResume(null)} resume={previewResume} />
    </JobSeekerLayout>
  )
}
