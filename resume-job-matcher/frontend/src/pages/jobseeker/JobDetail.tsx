import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useMatches } from '../../hooks/useMatches'
import { JobSeekerLayout } from './JobSeekerLayout'
import './jobseeker.css'

export default function JobDetail() {
  const { jobId } = useParams()
  const { matches, error, loading, refetch } = useMatches()
  const match = matches.find((item) => String(item.id) === jobId)

  return <JobSeekerLayout page="detail">
    {loading ? <div aria-label="Loading match details" className="mw-detail-skeleton" role="status"><span /><span /><span /></div>
      : error ? <section className="mw-state-panel" role="alert"><span className="mw-state-icon"><BriefcaseBusiness aria-hidden="true" size={20} /></span><h1>Match details are unavailable</h1><p>We couldn’t load this role right now. Try again in a moment.</p><Button className="mw-button mw-button-primary" onClick={refetch} type="button">Try again</Button></section>
        : !match ? <section className="mw-state-panel"><span className="mw-state-icon"><BriefcaseBusiness aria-hidden="true" size={20} /></span><h1>This match isn’t available</h1><p>It may have expired or is no longer included in your recommendations.</p><Button asChild className="mw-button mw-button-primary"><Link to="/jobs">Back to matches</Link></Button></section>
          : <article className="mw-detail-panel">
            <Link className="mw-back-link" to="/jobs"><ArrowLeft aria-hidden="true" size={15} /> All matches</Link>
            <p className="mw-eyebrow mw-detail-eyebrow">Match overview</p>
            <div className="mw-detail-heading">
              <div><h1>{match.job.title}</h1><p className="mw-detail-company">{match.job.company}</p><p className="mw-job-location"><MapPin aria-hidden="true" size={15} />{match.job.location}</p></div>
              <div aria-label={`${match.score}% similarity score`} className="mw-detail-score"><strong>{match.score}%</strong><span>similarity</span></div>
            </div>
            <section className="mw-detail-section"><h2>About this opportunity</h2><p>A full job description and detailed requirements are not available for this listing yet.</p></section>
            <section className="mw-detail-section"><h2>How to read your score</h2><p>This score reflects similarity between your profile and the role. It is not a hiring probability or a guarantee of suitability.</p></section>
            <div className="mw-detail-actions">
              {match.job.url && <Button asChild className="mw-button mw-button-primary"><a href={match.job.url} rel="noreferrer" target="_blank">View original listing <ArrowUpRight aria-hidden="true" size={15} /></a></Button>}
              <Link className="mw-text-link" to="/jobs"><ArrowLeft aria-hidden="true" size={14} /> Back to matches</Link>
            </div>
          </article>}
  </JobSeekerLayout>
}
