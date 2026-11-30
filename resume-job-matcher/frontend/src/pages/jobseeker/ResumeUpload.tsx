import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react'
import { getDashboard, type DashboardData } from '../../api/jobSeeker'
import { Button } from '../../components/ui/button'
import { ResumeUploadDropzone } from '../../components/jobseeker/ResumeUploadDropzone'
import { JobSeekerLayout } from './JobSeekerLayout'
import { ResumeManagement } from './Resumes'

export default function ResumeUploadPage() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [showAllSkills, setShowAllSkills] = useState(false)
  const [resumeListVersion, setResumeListVersion] = useState(0)
  const primaryResume = dashboard?.primary_resume
  const skills = primaryResume?.extracted_skills ?? []

  useEffect(() => {
    let active = true
    getDashboard()
      .then((data) => {
        if (active) setDashboard(data)
      })
      .catch(() => {
        if (active) setLoadError(true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function reloadDashboard() {
    setLoading(true)
    setLoadError(false)
    try {
      setDashboard(await getDashboard())
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  function handleUploadComplete() {
    setResumeListVersion((version) => version + 1)
    void reloadDashboard()
  }

  return (
    <JobSeekerLayout page="resume">
      <div className="mw-page-heading">
        <div>
          <p className="mw-eyebrow">Your documents</p>
          <h1>My resume</h1>
          <p>Upload and organize resume versions, then review the skills extracted from your primary resume.</p>
        </div>
      </div>

      <div className="mw-dashboard-grid">
        <ResumeUploadDropzone onUploaded={handleUploadComplete} />
        <section aria-labelledby="resume-skills-title" className="mw-section">
          <div className="mw-section-heading">
            <div>
              <p className="mw-section-kicker">Resume intelligence</p>
              <h2 id="resume-skills-title">Skills identified</h2>
            </div>
            <Sparkles aria-hidden="true" className="mw-heading-icon" size={18} />
          </div>
          {loading ? (
            <div aria-label="Loading primary resume skills" className="mw-match-skeleton" role="status"><span /><span /></div>
          ) : loadError ? (
            <div className="mw-inline-empty" role="alert">
              <p>We couldn’t load skills from your primary resume.</p>
              <Button className="mw-button mw-button-quiet" onClick={() => void reloadDashboard()} type="button" variant="ghost">Try again</Button>
            </div>
          ) : primaryResume && skills.length > 0 ? (
            <>
              <p className="mw-section-description">
                Extracted from {primaryResume.title}. These skills are read-only and come from resume analysis.
              </p>
              <div className="mw-skill-list">
                {(showAllSkills ? skills : skills.slice(0, 12)).map((skill, index) => (
                  <span className="mw-skill" key={`${skill}-${index}`}>{skill}</span>
                ))}
              </div>
              {skills.length > 12 && (
                <Button className="mt-4 px-0 text-primary" onClick={() => setShowAllSkills((visible) => !visible)} size="sm" type="button" variant="link">
                  {showAllSkills ? <>Show fewer <ChevronUp aria-hidden="true" /></> : <>Show all {skills.length} <ChevronDown aria-hidden="true" /></>}
                </Button>
              )}
            </>
          ) : (
            <div className="mw-inline-empty">
              <span className="mw-empty-mark"><Sparkles aria-hidden="true" size={16} /></span>
              <p>{primaryResume ? 'No skills were extracted from this resume.' : 'Upload a resume and set it as primary to see extracted skills.'}</p>
            </div>
          )}
        </section>
      </div>

      <div className="mt-5">
        <ResumeManagement key={resumeListVersion} onChanged={() => { void reloadDashboard() }} />
      </div>
    </JobSeekerLayout>
  )
}
