import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, MapPin, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMatches } from '../../hooks/useMatches'
import { Button } from '../../components/ui/button'
import './jobs.css'

export default function JobResults() {
  const { matches, error, loading, refetch } = useMatches()
  const [search, setSearch] = useState('')
  const [location, setLocation] = useState('')
  const [minimumScore, setMinimumScore] = useState('0')

  const filteredMatches = useMemo(() => {
    const searchTerm = search.trim().toLocaleLowerCase()
    const locationTerm = location.trim().toLocaleLowerCase()
    const minimum = Number(minimumScore)

    return matches.filter(({ score, job }) => (
      score >= minimum
      && (!searchTerm || `${job.title} ${job.company}`.toLocaleLowerCase().includes(searchTerm))
      && (!locationTerm || job.location.toLocaleLowerCase().includes(locationTerm))
    ))
  }, [location, matches, minimumScore, search])

  return (
    <main className="jobs-page">
      <header className="jobs-topbar">
        <Link aria-label="Matchwise dashboard" className="jobs-brand" to="/dashboard">
          <span className="jobs-brand-mark"><BriefcaseBusiness aria-hidden="true" size={16} /></span>
          <span>matchwise</span>
        </Link>
        <Link className="jobs-back-link" to="/dashboard"><ArrowLeft aria-hidden="true" size={15} /> Dashboard</Link>
      </header>

      <section className="jobs-content">
        <p className="jobs-eyebrow">Career opportunities</p>
        <div className="jobs-title-row">
          <div>
            <h1>Job matches</h1>
            <p className="jobs-intro">Explore roles ranked against your profile. A match score reflects similarity, not the likelihood of being hired.</p>
          </div>
          {!loading && !error && <span className="jobs-result-count">{filteredMatches.length} {filteredMatches.length === 1 ? 'role' : 'roles'}</span>}
        </div>

        <section aria-label="Filter job matches" className="jobs-filters">
          <label className="job-search-field">
            <Search aria-hidden="true" size={16} />
            <span className="visually-hidden">Search title or company</span>
            <input onChange={(event) => setSearch(event.target.value)} placeholder="Search title or company" type="search" value={search} />
          </label>
          <label className="job-search-field">
            <MapPin aria-hidden="true" size={16} />
            <span className="visually-hidden">Filter by location</span>
            <input onChange={(event) => setLocation(event.target.value)} placeholder="Location" type="search" value={location} />
          </label>
          <label className="job-score-filter">
            <span>Minimum match</span>
            <select onChange={(event) => setMinimumScore(event.target.value)} value={minimumScore}>
              <option value="0">Any score</option>
              <option value="50">50% and above</option>
              <option value="70">70% and above</option>
              <option value="80">80% and above</option>
            </select>
          </label>
        </section>

        {loading ? (
          <div aria-label="Loading job matches" className="jobs-list" role="status">
            {[0, 1, 2].map((item) => <div className="job-skeleton" key={item}><span /><span /><span /></div>)}
          </div>
        ) : error ? (
          <section className="jobs-state" role="alert">
            <span className="jobs-state-icon"><BriefcaseBusiness aria-hidden="true" size={20} /></span>
            <h2>Matches are temporarily unavailable</h2>
            <p>We couldn’t load recommendations right now. Your profile is safe; please try again shortly.</p>
            <Button className="jobs-primary-button" onClick={refetch} type="button">Try again</Button>
          </section>
        ) : matches.length === 0 ? (
          <section className="jobs-state">
            <span className="jobs-state-icon"><BriefcaseBusiness aria-hidden="true" size={20} /></span>
            <h2>No recommendations yet</h2>
            <p>There are no job matches available right now. Keep your resume up to date and check back when new roles are added.</p>
            <Button asChild className="jobs-primary-button"><Link to="/resume">Review my resume</Link></Button>
          </section>
        ) : filteredMatches.length === 0 ? (
          <section className="jobs-state">
            <span className="jobs-state-icon"><Search aria-hidden="true" size={20} /></span>
            <h2>No roles fit these filters</h2>
            <p>Try a different title, company, location, or minimum match score.</p>
            <Button className="jobs-secondary-button" onClick={() => { setSearch(''); setLocation(''); setMinimumScore('0') }} type="button">Clear filters</Button>
          </section>
        ) : (
          <div aria-label="Job match results" className="jobs-list">
            {filteredMatches.map(({ id, score, job }) => (
              <article className="job-result" key={id}>
                <div className="job-result-main">
                  <div className="job-company-mark" aria-hidden="true">{job.company.trim().slice(0, 1).toUpperCase() || 'J'}</div>
                  <div className="job-result-copy">
                    <h2><Link to={`/jobs/${id}`}>{job.title}</Link></h2>
                    <p className="job-company">{job.company}</p>
                    <p className="job-location"><MapPin aria-hidden="true" size={14} />{job.location}</p>
                  </div>
                  <div className="job-result-score">
                    <strong>{score}%</strong>
                    <span>similarity</span>
                  </div>
                </div>
                <div className="job-result-footer">
                  <span>Similarity score, not a hiring probability</span>
                  <Link className="job-details-link" to={`/jobs/${id}`}>View match details <ArrowUpRight aria-hidden="true" size={14} /></Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
