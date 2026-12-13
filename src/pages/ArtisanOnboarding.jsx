import React, { useEffect, useState } from 'react'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Spinner from '../components/ui/Spinner'
import AvatarUpload from '../components/features/AvatarUpload'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { saveOwnProvider, updateOwnProfile } from '../supabase/profiles'
import { SERVICE_CATEGORIES_GROUPED } from '../utils/serviceCatalog'
import { NIGERIAN_STATES } from '../utils/constants'
import toast from 'react-hot-toast'

// Artisan setup. One account can hold a homeowner profile plus this
// artisan profile. Saving here creates the provider row as pending.
// An admin approves it before it shows in the services list.
const ArtisanOnboarding = () => {
  const { goView, VIEWS, switchMode, MODES } = useApp()
  const { currentUser, userProfile, providerProfile, refreshProfile } = useAuth()

  const [skill, setSkill] = useState('')
  const [bio, setBio] = useState('')
  const [state, setState] = useState('')
  const [serviceArea, setServiceArea] = useState('')
  const [years, setYears] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (loaded) return
    if (providerProfile) {
      setSkill(providerProfile.skill || '')
      setBio(providerProfile.bio || '')
      setState(providerProfile.state || userProfile?.state || '')
      setServiceArea(providerProfile.serviceArea || '')
      setYears(providerProfile.yearsExperience ?? '')
      setLoaded(true)
    } else if (userProfile) {
      setState(userProfile.state || '')
      setLoaded(true)
    }
  }, [loaded, providerProfile, userProfile])

  const status = providerProfile?.status || null

  const handleSave = async () => {
    const errs = {}
    if (!skill) errs.skill = 'Pick your main skill'
    if (!state) errs.state = 'Pick your state'
    if (!serviceArea.trim()) errs.serviceArea = 'Write the area you cover'
    if (bio.trim().length < 20) errs.bio = 'Write a short bio of at least 20 characters'
    if (years !== '' && (Number.isNaN(Number(years)) || Number(years) < 0 || Number(years) > 70)) {
      errs.years = 'Enter your years of experience as a number'
    }
    if (Object.keys(errs).length) { setErrors(errs); return }
    if (!currentUser?.id) { toast.error('Please sign in first.'); return }

    setSaving(true)
    try {
      await saveOwnProvider(currentUser.id, {
        skill,
        skills: [skill],
        bio: bio.trim(),
        state,
        serviceArea: serviceArea.trim(),
        yearsExperience: years === '' ? null : Number(years),
        photoURL: userProfile?.photoURL || userProfile?.avatarUrl || providerProfile?.photoURL || providerProfile?.avatarUrl || null,
      })
      await updateOwnProfile(currentUser.id, { preferredMode: 'artisan' })
      await refreshProfile()
      toast.success(
        status === 'approved'
          ? 'Artisan profile saved.'
          : 'Artisan profile saved. It is waiting for approval.'
      )
      await switchMode(MODES.ARTISAN, { providerReady: true })
    } catch (err) {
      console.error('[ArtisanOnboarding] save failed', err)
      toast.error('Could not save your artisan profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const inputClass = (bad) =>
    `w-full border rounded-sm px-4 py-3 text-base text-ink placeholder:text-ink-4 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors ${bad ? 'border-danger' : 'border-border'}`

  return (
    <AppShell>
      <PageHeader title="Artisan Setup" onBack={() => goView(VIEWS.ACCOUNT)} backView={VIEWS.ACCOUNT} />

      <div className="px-content pt-2 pb-10 flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-bold text-ink mb-1">Set up your artisan profile</h2>
          <p className="text-sm text-ink-3">
            Homeowners will see this after approval. You can still switch back to homeowner mode any time.
          </p>
        </div>

        <div className="card p-4 flex items-center gap-4">
          <AvatarUpload size="lg" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">Profile photo</p>
            <p className="text-xs text-ink-3 mt-0.5">
              Tap the camera to add or change your photo. Homeowners see it on your artisan profile after approval.
            </p>
          </div>
        </div>

        {status === 'pending' && (
          <div className="rounded-sm p-3" style={{ background: '#FEF9EE', border: '1px solid #F5A62340' }}>
            <p className="text-xs font-bold text-ink">Waiting for approval</p>
            <p className="text-xs text-ink-3 mt-0.5">
              Your artisan profile is saved. It will show in the services list after an admin approves it.
            </p>
          </div>
        )}
        {status === 'approved' && (
          <div className="rounded-sm p-3" style={{ background: '#F0FDF4', border: '1px solid #bbf7d0' }}>
            <p className="text-xs font-bold text-ink">Approved</p>
            <p className="text-xs text-ink-3 mt-0.5">
              Your artisan profile is live in the services list.
            </p>
          </div>
        )}
        {status === 'rejected' && (
          <div className="rounded-sm p-3" style={{ background: '#FEF2F2', border: '1px solid #fecaca' }}>
            <p className="text-xs font-bold text-ink">Not approved yet</p>
            <p className="text-xs text-ink-3 mt-0.5">
              Check your details below. Save again to send it back for review.
            </p>
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">Main skill</label>
          <select
            value={skill}
            onChange={(e) => { setSkill(e.target.value); setErrors((p) => ({ ...p, skill: '' })) }}
            className={`${inputClass(errors.skill)} bg-white ${!skill ? 'text-ink-4' : 'text-ink'}`}
          >
            <option value="" disabled>Select your skill</option>
            {Object.entries(SERVICE_CATEGORIES_GROUPED).map(([category, services]) => (
              <optgroup key={category} label={category}>
                {services.map((svc) => (
                  <option key={svc.value} value={svc.value}>{svc.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
          {errors.skill && <p className="text-xs text-danger mt-1">{errors.skill}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">About your work</label>
          <textarea
            value={bio}
            onChange={(e) => { setBio(e.target.value); setErrors((p) => ({ ...p, bio: '' })) }}
            placeholder="Tell homeowners what you do well. Mention the kind of jobs you handle."
            rows={4}
            maxLength={600}
            className={inputClass(errors.bio)}
          />
          {errors.bio && <p className="text-xs text-danger mt-1">{errors.bio}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">State</label>
          <select
            value={state}
            onChange={(e) => { setState(e.target.value); setErrors((p) => ({ ...p, state: '' })) }}
            className={`${inputClass(errors.state)} bg-white ${!state ? 'text-ink-4' : 'text-ink'}`}
          >
            <option value="" disabled>Select your state</option>
            {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {errors.state && <p className="text-xs text-danger mt-1">{errors.state}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">Service area</label>
          <input
            type="text"
            value={serviceArea}
            onChange={(e) => { setServiceArea(e.target.value); setErrors((p) => ({ ...p, serviceArea: '' })) }}
            placeholder="e.g. Gwarinpa, Kubwa, Wuse"
            className={inputClass(errors.serviceArea)}
          />
          {errors.serviceArea && <p className="text-xs text-danger mt-1">{errors.serviceArea}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-ink-2 mb-1.5">
            Years of experience <span className="font-normal text-ink-4">(optional)</span>
          </label>
          <input
            type="number"
            min="0"
            max="70"
            value={years}
            onChange={(e) => { setYears(e.target.value); setErrors((p) => ({ ...p, years: '' })) }}
            placeholder="e.g. 5"
            className={inputClass(errors.years)}
          />
          {errors.years && <p className="text-xs text-danger mt-1">{errors.years}</p>}
        </div>

        <button onClick={handleSave} disabled={saving} className="btn-primary w-full py-3.5 mt-1">
          {saving ? <Spinner size="sm" color="white" /> : status ? 'Save Changes' : 'Save Artisan Profile'}
        </button>
      </div>
    </AppShell>
  )
}

export default ArtisanOnboarding
