import { useMemo, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, MapPin, Search, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { useMatches } from '../../hooks/useMatches'
import { JobSeekerLayout } from './JobSeekerLayout'
import './jobseeker.css'

export default function JobResults() {
  const { matches, error, loading, refetch } = useMatches()
  const [search, setSearch] = useState('')
  const [location, setLocation] = useState('')
  const [minimumScore, setMinimumScore] = useState('0')
  const hasFilters = Boolean(search.trim() || location.trim() || minimumScore !== '0')
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase()
    const place = location.trim().toLocaleLowerCase()
    const minimum = Number(minimumScore)
    return matches.filter(({ score, job }) => score >= minimum
      && (!term || `${job.title} ${job.company}`.toLocaleLowerCase().includes(term))
      && (!place || job.location.toLocaleLowerCase().includes(place)))
  }, [location, matches, minimumScore, search])

  function clearFilters() {
    setSearch('')
    setLocation('')
    setMinimumScore('0')
  }

  return (
    <JobSeekerLayout page="matches">
      <div className="mw-page-heading mw-matches-heading">
        <div><p className="mw-eyebrow">Job discovery</p><h1>Matches for you</h1><p>Explore roles ranked by profile similarity. A score is not a prediction of hiring success.</p></div>
        {!loading && !error && <span className="mw-result-count">{filtered.length} {filtered.length === 1 ? 'role' : 'roles'}</span>}
      </div>

      <section aria-label="Filter job matches" className="mw-filter-bar">
        <label className="mw-filter-search"><Search aria-hidden="true" size={17} /><span className="mw-visually-hidden">Search title or company</span><input onChange={(event) => setSearch(event.target.value)} placeholder="Search title or company" type="search" value={search} /></label>
        <label className="mw-filter-search"><MapPin aria-hidden="true" size={17} /><span className="mw-visually-hidden">Filter by location</span><input onChange={(event) => setLocation(event.target.value)} placeholder="Location" type="search" value={location} /></label>
        <label className="mw-score-filter"><SlidersHorizontal aria-hidden="true" size={16} /><span>Minimum score</span><select onChange={(event) => setMinimumScore(event.target.value)} value={minimumScore}><option value="0">Any</option><option value="50">50%+</option><option value="70">70%+</option><option value="80">80%+</option></select></label>
        {hasFilters && <Button className="mw-clear-filters" onClick={clearFilters} type="button" variant="ghost">Clear filters</Button>}
      </section>

      {loading ? <div aria-label="Loading job matches" className="mw-job-list" role="status">{[0, 1, 2].map((item) => <div className="mw-job-skeleton" key={item}><span /><span /><span /></div>)}</div>
        : error ? <section className="mw-state-panel" role="alert"><span className="mw-state-icon"><BriefcaseBusiness aria-hidden="true" size={20} /></span><h2>Matches are temporarily unavailable</h2><p>We couldn’t load recommendations. Please try again in a moment.</p><Button className="mw-button mw-button-primary" onClick={refetch} type="button">Try again</Button></section>
          : hasFilters && filtered.length === 0 ? <section className="mw-state-panel"><span className="mw-state-icon"><Search aria-hidden="true" size={20} /></span><h2>No roles match these filters</h2><p>Adjust your search, location, or minimum score above to see more results.</p><Button className="mw-button mw-button-secondary" onClick={clearFilters} type="button">Clear filters</Button></section>
            : matches.length === 0 ? <section className="mw-state-panel"><span className="mw-state-icon"><BriefcaseBusiness aria-hidden="true" size={20} /></span><h2>No recommendations yet</h2><p>There are no matches to show right now. Keep your resume up to date and check back when new opportunities are available.</p><Button asChild className="mw-button mw-button-primary"><Link to="/resume">Review my resume <ArrowRight aria-hidden="true" size={15} /></Link></Button></section>
              : <div aria-label="Job match results" className="mw-job-list">{filtered.map(({ id, score, job }) => <article className="mw-job-row" key={id}>
                <div className="mw-company-mark" aria-hidden="true">{job.company.trim().slice(0, 1).toUpperCase() || 'J'}</div>
                <div className="mw-job-main"><h2><Link to={`/jobs/${id}`}>{job.title}</Link></h2><p className="mw-job-company">{job.company}</p><p className="mw-job-location"><MapPin aria-hidden="true" size={14} />{job.location}</p></div>
                <div className="mw-job-score"><strong>{score}%</strong><span>similarity</span></div>
                <Link className="mw-job-link" to={`/jobs/${id}`}>View match <ArrowRight aria-hidden="true" size={15} /></Link>
              </article>)}</div>}
      <p className="mw-score-disclaimer">Match scores reflect similarity between your resume and the role. They do not measure your likelihood of being hired.</p>
    </JobSeekerLayout>
  )
}
