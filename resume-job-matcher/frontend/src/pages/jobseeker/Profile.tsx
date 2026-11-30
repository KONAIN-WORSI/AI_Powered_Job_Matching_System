import { useEffect, useState, type FormEvent } from 'react'
import { FileText, PencilLine, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getProfile, updateProfile, type JobSeekerProfile } from '../../api/jobSeeker'
import { Toast, type ToastMessage } from '../../components/common/Toast'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { JobSeekerLayout } from './JobSeekerLayout'

const emptyProfile: JobSeekerProfile = {
  full_name: '',
  headline: '',
  country: '',
  city: '',
  years_experience: null,
  bio: '',
}

function ProfileValue({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div className="min-w-0 border-b border-border py-3">
      <dt className="mb-1 text-xs text-muted-foreground">{label}</dt>
      <dd className="m-0 min-h-5 whitespace-pre-wrap text-sm">{value ?? ''}</dd>
    </div>
  )
}

export default function Profile() {
  const [profile, setProfile] = useState<JobSeekerProfile>(emptyProfile)
  const [draft, setDraft] = useState<JobSeekerProfile>(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  useEffect(() => {
    let active = true
    getProfile()
      .then((data) => {
        if (active) {
          setProfile({ ...emptyProfile, ...data })
          setLoadError(false)
        }
      })
      .catch(() => {
        if (active) {
          setLoadError(true)
          setToast({ type: 'error', text: 'We couldn’t load your profile. Please try again.' })
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    const changes = { ...draft, years_experience: draft.years_experience ?? 0 }
    try {
      const saved = await updateProfile(changes)
      setProfile({ ...emptyProfile, ...saved })
      setDraft({ ...emptyProfile, ...saved })
      setEditing(false)
      setToast({ type: 'success', text: 'Your profile has been saved.' })
    } catch {
      setToast({ type: 'error', text: 'Your changes could not be saved. Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  function updateField<Key extends keyof JobSeekerProfile>(field: Key, value: JobSeekerProfile[Key]) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  function startEditing() {
    setDraft({ ...profile })
    setEditing(true)
  }

  function cancelEditing() {
    setDraft({ ...profile })
    setEditing(false)
  }

  function retryLoad() {
    setLoading(true)
    setLoadError(false)
    getProfile()
      .then((data) => {
        setProfile({ ...emptyProfile, ...data })
        setDraft({ ...emptyProfile, ...data })
      })
      .catch(() => {
        setLoadError(true)
        setToast({ type: 'error', text: 'We couldn’t load your profile. Please try again.' })
      })
      .finally(() => setLoading(false))
  }

  return (
    <JobSeekerLayout page="profile">
      <div className="mx-auto w-full max-w-5xl space-y-9">
        <header className="mw-page-heading">
          <div>
            <p className="mw-eyebrow">Your account</p>
            <h1>My profile</h1>
            <p>Your professional details and resume library.</p>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/resume"><FileText aria-hidden="true" strokeWidth={1.5} />Manage resumes</Link>
          </Button>
        </header>

        <section aria-labelledby="profile-details-title" className="border border-border bg-card p-5 sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div>
              <p className="mw-section-kicker">Personal details</p>
              <h2 className="m-0 font-heading text-2xl font-normal" id="profile-details-title">Profile information</h2>
            </div>
            {!loading && !loadError && !editing && (
              <Button aria-label="Edit profile" onClick={startEditing} size="icon" title="Edit profile" type="button" variant="ghost">
                <PencilLine aria-hidden="true" strokeWidth={1.5} />
              </Button>
            )}
          </div>

          {loading ? (
            <div aria-label="Loading profile" className="grid gap-3" role="status">
              {[1, 2, 3, 4].map((item) => <div className="h-12 animate-pulse bg-muted" key={item} />)}
            </div>
          ) : loadError ? (
            <div className="grid justify-items-start gap-3 py-5">
              <p className="m-0 text-sm text-muted-foreground">Profile details could not be loaded.</p>
              <Button onClick={retryLoad} size="sm" type="button" variant="outline">Try again</Button>
            </div>
          ) : editing ? (
            <form className="space-y-5" onSubmit={(event) => void saveProfile(event)}>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="grid gap-2 text-sm font-medium" htmlFor="full-name">
                  Full name
                  <Input autoComplete="name" id="full-name" onChange={(event) => updateField('full_name', event.target.value)} required value={draft.full_name} />
                </label>
                <label className="grid gap-2 text-sm font-medium" htmlFor="headline">
                  Headline
                  <Input id="headline" onChange={(event) => updateField('headline', event.target.value)} value={draft.headline ?? ''} />
                </label>
                <label className="grid gap-2 text-sm font-medium" htmlFor="city">
                  City
                  <Input autoComplete="address-level2" id="city" onChange={(event) => updateField('city', event.target.value)} value={draft.city ?? ''} />
                </label>
                <label className="grid gap-2 text-sm font-medium" htmlFor="country">
                  Country code
                  <Input autoComplete="country-name" id="country" maxLength={2} onChange={(event) => updateField('country', event.target.value)} placeholder="e.g. NP" value={draft.country ?? ''} />
                </label>
                <label className="grid gap-2 text-sm font-medium sm:max-w-xs" htmlFor="years-experience">
                  Years of experience
                  <Input
                    id="years-experience"
                    min="0"
                    onChange={(event) => updateField('years_experience', event.target.value === '' ? null : Number(event.target.value))}
                    step="1"
                    type="number"
                    value={draft.years_experience ?? ''}
                  />
                </label>
              </div>
              <label className="grid gap-2 text-sm font-medium" htmlFor="bio">
                Bio
                <Textarea id="bio" maxLength={2000} onChange={(event) => updateField('bio', event.target.value)} value={draft.bio ?? ''} />
              </label>
              <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                <Button disabled={saving} onClick={cancelEditing} type="button" variant="outline">
                  <X aria-hidden="true" strokeWidth={1.5} />Cancel
                </Button>
                <Button disabled={saving} type="submit">{saving ? 'Saving…' : 'Save changes'}</Button>
              </div>
            </form>
          ) : (
            <dl className="m-0 grid gap-x-8 sm:grid-cols-2">
              <ProfileValue label="Full name" value={profile.full_name} />
              <ProfileValue label="Headline" value={profile.headline} />
              <ProfileValue label="City" value={profile.city} />
              <ProfileValue label="Country" value={profile.country} />
              <ProfileValue label="Years of experience" value={profile.years_experience} />
              <div className="sm:col-span-2"><ProfileValue label="Bio" value={profile.bio} /></div>
            </dl>
          )}
        </section>

      </div>
      <Toast message={toast} onClose={() => setToast(null)} />
    </JobSeekerLayout>
  )
}
