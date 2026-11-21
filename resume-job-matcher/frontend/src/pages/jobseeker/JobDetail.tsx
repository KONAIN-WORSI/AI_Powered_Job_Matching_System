import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useMatches } from '../../hooks/useMatches'
import './jobs.css'

export default function JobDetail() {
  const { jobId } = useParams()
  const { matches, error, loading, refetch } = useMatches()
  const match = matches.find((item) => String(item.id) === jobId)

  return (
    <main className="jobs-page">
      <header className="jobs-topbar">
        <Link aria-label="Matchwise dashboard" className="jobs-brand" to="/dashboard">
          <span className="jobs-brand-mark"><BriefcaseBusiness aria-hidden="true" size={16} /></span>
          <span>matchwise</span>
        </Link>
        <Link className="jobs-back-link" to="/jobs"><ArrowLeft aria-hidden="true" size={15} /> All matches</Link>
      </header>

      <section className="jobs-content job-detail-content">
        {loading ? (
          <div aria-label="Loading job details" className="job-detail-skeleton" role="status"><span /><span /><span /></div>
        ) : error ? (
          <section className="jobs-state" role="alert">
            <span className="jobs-state-icon"><BriefcaseBusiness aria-hidden="true" size={20} /></span>
            <h1>Job details are temporarily unavailable</h1>
            <p>We couldn’t load this match right now. Please try again.</p>
            <Button className="jobs-primary-button" onClick={refetch} type="button">Try again</Button>
          </section>
        ) : !match ? (
          <section className="jobs-state">
            <span className="jobs-state-icon"><BriefcaseBusiness aria-hidden="true" size={20} /></span>
            <h1>This match isn’t available</h1>
            <p>It may have expired or no longer be included in your recommendations.</p>
            <Button asChild className="jobs-primary-button"><Link to="/jobs">Back to matches</Link></Button>
          </section>
        ) : (
          <article className="job-detail">
            <p className="jobs-eyebrow">Match overview</p>
            <div className="job-detail-heading">
              <div>
                <h1>{match.job.title}</h1>
                <p className="job-detail-company">{match.job.company}</p>
                <p className="job-location"><MapPin aria-hidden="true" size={15} />{match.job.location}</p>
              </div>
              <div aria-label={`${match.score}% similarity score`} className="detail-score">
                <strong>{match.score}%</strong>
                <span>similarity</span>
              </div>
            </div>

            <section className="job-detail-section">
              <h2>About this opportunity</h2>
              <p>The job description and detailed requirements are not available in the current listing data.</p>
            </section>
            <section className="job-detail-section match-explainer">
              <h2>About your score</h2>
              <p>This score represents similarity between your profile and the role. It is not a hiring probability or a guarantee of suitability.</p>
            </section>

            <div className="job-detail-actions">
              <Button asChild className="jobs-primary-button">
                <a href={match.job.url} rel="noreferrer" target="_blank">View original listing <ArrowUpRight aria-hidden="true" size={15} /></a>
              </Button>
              <Link className="jobs-secondary-link" to="/jobs"><ArrowLeft aria-hidden="true" size={14} /> Back to matches</Link>
            </div>
          </article>
        )}
      </section>
    </main>
  )
}
