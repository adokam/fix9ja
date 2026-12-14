import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Users, Clock, BadgeCheck, UserX, Search, RefreshCw, ShieldAlert,
  Phone, Mail, Briefcase, CalendarDays, Check, X, ClipboardList,
} from 'lucide-react'
import toast from 'react-hot-toast'
import AppShell from '../components/layout/AppShell'
import PageHeader from '../components/layout/PageHeader'
import Avatar from '../components/ui/Avatar'
import Modal from '../components/ui/Modal'
import Spinner from '../components/ui/Spinner'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { fetchAdminData, setProviderStatus, setUserSuspended, resolveDispute, runAutoRelease } from '../supabase/admin'
import { listReports, updateReport } from '../supabase/safety'
import { fetchJobPhotoUrls } from '../supabase/jobs'
import { formatDate, formatPhone, formatNaira } from '../utils/format'
import { JobStatusBadge } from '../components/ui/Badge'

const STATUS_STYLES = {
  pending: 'bg-amber/10 text-amber border-amber/30',
  approved: 'bg-green-lt text-brand border-green-200',
  rejected: 'bg-red-50 text-danger border-red-200',
}

const STATUS_LABELS = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
}

const ROLE_LABELS = {
  user: 'Homeowner',
  provider_pending: 'Artisan waiting',
  provider: 'Artisan',
  artisan: 'Artisan',
  admin: 'Admin',
}

const StatCard = ({ icon: Icon, label, value, tone }) => (
  <div className="card p-4">
    <span className={`w-9 h-9 rounded-full flex items-center justify-center ${tone}`}>
      <Icon size={18} strokeWidth={1.8} />
    </span>
    <p className="text-2xl font-extrabold text-ink mt-3 leading-none">{value}</p>
    <p className="text-xs font-semibold text-ink-3 mt-1.5">{label}</p>
  </div>
)

const DetailRow = ({ icon: Icon, children }) => (
  <p className="flex items-start gap-2 text-sm text-ink-2">
    <Icon size={15} className="text-ink-4 flex-shrink-0 mt-0.5" />
    <span className="min-w-0 break-words">{children}</span>
  </p>
)


const REASON_LABELS = {
  work_not_done: 'Work not done',
  work_done_badly: 'Work done badly',
  work_not_finished: 'Work not finished',
  property_damaged: 'Property damaged',
  different_work: 'Different work from agreement',
  other: 'Other',
}

const DisputeCard = ({ dispute, job, escrow, onResolved }) => {
  const [resolution, setResolution] = useState('full_release')
  const [refund, setRefund] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [photoUrls, setPhotoUrls] = useState([])
  const [replyUrls, setReplyUrls] = useState([])
  const open = dispute.status !== 'resolved' && dispute.status !== 'fix_accepted'

  useEffect(() => {
    let alive = true
    fetchJobPhotoUrls(dispute.photoPaths).then((urls) => { if (alive) setPhotoUrls(urls) }).catch(() => {})
    fetchJobPhotoUrls(dispute.artisanPhotoPaths).then((urls) => { if (alive) setReplyUrls(urls) }).catch(() => {})
    return () => { alive = false }
  }, [dispute.id])

  const submit = async () => {
    if (saving) return
    if (!note.trim()) { toast.error('Write a short decision note first.'); return }
    let refundAmount = null
    if (resolution === 'part_split') {
      refundAmount = Number(refund)
      if (!refundAmount || refundAmount <= 0 || (escrow && refundAmount >= escrow.amount)) {
        toast.error('Refund part must be above zero and below the escrow amount.')
        return
      }
    }
    setSaving(true)
    try {
      await resolveDispute(dispute.id, resolution, refundAmount, note.trim())
      toast.success('Dispute decision saved')
      await onResolved()
    } catch (err) {
      console.error('[Admin] resolve dispute failed', err)
      toast.error(err?.message || 'Decision did not save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const photos = (urls, label) => urls.length > 0 && (
    <div>
      <p className="text-xs font-bold text-ink-3 mb-1.5">{label}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {urls.map((url) => (
          <a key={url} href={url} target="_blank" rel="noreferrer" className="flex-shrink-0">
            <img src={url} alt={label} className="w-20 h-20 object-cover rounded-xl border border-border" />
          </a>
        ))}
      </div>
    </div>
  )

  return (
    <article className="card p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-ink">{job ? `${job.skill} job` : 'Job'}</p>
          <p className="text-xs text-ink-3 mt-0.5">
            {job ? `${job.homeownerName} booked ${job.artisanName}` : ''}
          </p>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${open ? 'bg-red-50 text-danger border-red-200' : 'bg-green-lt text-brand border-green-200'}`}>
          {dispute.status.replace(/_/g, ' ')}
        </span>
      </div>
      {escrow && (
        <p className="text-sm text-ink-2">
          Escrow <span className="font-bold text-ink">{formatNaira(escrow.amount)}</span>
          {' '}· status {escrow.status.replace(/_/g, ' ')}
        </p>
      )}
      <div className="bg-surface border border-border rounded-xl p-3">
        <p className="text-xs font-bold text-ink-3">Homeowner side · {REASON_LABELS[dispute.reason] || dispute.reason}</p>
        <p className="text-sm text-ink-2 mt-1 leading-relaxed">{dispute.description}</p>
      </div>
      {photos(photoUrls, 'Homeowner photos')}
      {dispute.artisanResponse ? (
        <div className="bg-surface border border-border rounded-xl p-3">
          <p className="text-xs font-bold text-ink-3">Artisan side</p>
          <p className="text-sm text-ink-2 mt-1 leading-relaxed">{dispute.artisanResponse}</p>
          {dispute.status === 'fix_offered' && (
            <p className="text-xs font-bold text-brand mt-1.5">Artisan offered a free fix.</p>
          )}
        </div>
      ) : open && (
        <p className="text-xs font-semibold text-ink-3">
          Waiting for artisan response. Deadline {dispute.responseDeadline ? formatDate(dispute.responseDeadline) : 'not stated'}.
        </p>
      )}
      {photos(replyUrls, 'Artisan photos')}
      {job && (
        <p className="text-xs text-ink-3 leading-relaxed">
          Job detail: {job.description}
        </p>
      )}
      {!open && dispute.resolutionNote && (
        <p className="text-sm text-ink-2">
          Decision: <span className="font-bold">{(dispute.resolution || '').replace(/_/g, ' ')}</span>. {dispute.resolutionNote}
        </p>
      )}
      {open && (
        <div className="flex flex-col gap-2.5 border-t border-border pt-3">
          <label className="text-xs font-bold text-ink-3" htmlFor={`res-${dispute.id}`}>Decision</label>
          <select id={`res-${dispute.id}`} value={resolution} onChange={(e) => setResolution(e.target.value)} className="input-field">
            <option value="full_release">Full release to artisan</option>
            <option value="full_refund">Full refund to homeowner</option>
            <option value="part_split">Part refund, part release</option>
            <option value="fix_first">Artisan must fix first</option>
          </select>
          {resolution === 'part_split' && (
            <input
              type="number" inputMode="numeric" min="1" value={refund}
              onChange={(e) => setRefund(e.target.value)}
              placeholder="Refund amount for homeowner"
              className="input-field" aria-label="Refund amount for homeowner"
            />
          )}
          <textarea
            value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500}
            placeholder="Decision note both sides will see"
            className="input-field resize-none" aria-label="Decision note"
          />
          <button type="button" onClick={submit} disabled={saving} className="btn-primary w-full py-3">
            {saving ? <Spinner size="sm" color="white" /> : 'Save Decision'}
          </button>
        </div>
      )}
    </article>
  )
}

const REPORT_STATUS_STYLES = {
  open: 'bg-red-50 text-danger border-red-200',
  reviewing: 'bg-amber/10 text-amber border-amber/30',
  resolved: 'bg-green-lt text-brand border-green-200',
  dismissed: 'bg-surface text-ink-3 border-border',
}

const ReportCard = ({ report, reporter, reported, job, onUpdated, onSuspend }) => {
  const [note, setNote] = useState(report.adminNote || '')
  const [savingStatus, setSavingStatus] = useState('')

  const save = async (status) => {
    if (savingStatus) return
    setSavingStatus(status)
    try {
      await updateReport(report.id, status, note)
      toast.success('Report updated')
      await onUpdated()
    } catch (err) {
      console.error('[Admin] update report failed', err)
      toast.error(err?.message || 'Report update did not save. Please try again.')
    } finally {
      setSavingStatus('')
    }
  }

  return (
    <article className="card p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-ink">{report.reasonLabel}</p>
          <p className="text-xs text-ink-3 mt-0.5 leading-relaxed">
            {reporter?.fullName || 'A user'} reported {reported?.fullName || 'a user'}
            {report.createdAt ? ` · ${formatDate(report.createdAt)}` : ''}
          </p>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${REPORT_STATUS_STYLES[report.status] || REPORT_STATUS_STYLES.open}`}>
          {report.status}
        </span>
      </div>

      {report.details ? (
        <div className="bg-surface border border-border rounded-xl p-3">
          <p className="text-xs font-bold text-ink-3">Reporter details</p>
          <p className="text-sm text-ink-2 mt-1 leading-relaxed">{report.details}</p>
        </div>
      ) : (
        <p className="text-sm text-ink-3">No details were written.</p>
      )}

      <div className="flex flex-col gap-1.5">
        {reporter?.email && (
          <DetailRow icon={Mail}>Reporter: {reporter.email}</DetailRow>
        )}
        {reported?.email && (
          <DetailRow icon={Mail}>Reported: {reported.email}</DetailRow>
        )}
        {job ? (
          <DetailRow icon={Briefcase}>
            {job.skill} job · {job.homeownerName} booked {job.artisanName} · status {job.status.replace(/_/g, ' ')}
          </DetailRow>
        ) : report.jobId ? (
          <DetailRow icon={Briefcase}>Job report. Job details are not in the loaded list.</DetailRow>
        ) : (
          <DetailRow icon={Briefcase}>Profile report. No job is tied to it.</DetailRow>
        )}
      </div>

      <div className="flex flex-col gap-2.5 border-t border-border pt-3">
        <label className="text-xs font-bold text-ink-3" htmlFor={`report-note-${report.id}`}>
          Admin note
        </label>
        <textarea
          id={`report-note-${report.id}`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={1000}
          placeholder="Write what you checked or decided"
          className="input-field resize-none"
        />
        <div className="grid grid-cols-3 gap-2">
          {[
            { status: 'reviewing', label: 'Reviewing' },
            { status: 'resolved', label: 'Resolved' },
            { status: 'dismissed', label: 'Dismissed' },
          ].map((item) => (
            <button
              key={item.status}
              type="button"
              onClick={() => save(item.status)}
              disabled={Boolean(savingStatus) || report.status === item.status}
              className="btn-outline px-2 py-2.5 text-sm"
            >
              {savingStatus === item.status ? <Spinner size="sm" /> : item.label}
            </button>
          ))}
        </div>
        {reported && !reported.suspended && (
          <button
            type="button"
            onClick={() => onSuspend(reported)}
            className="btn-outline w-full py-3 !text-danger !border-red-200"
          >
            Suspend reported user
          </button>
        )}
        {reported?.suspended && (
          <p className="text-xs font-bold text-danger">Reported user is suspended.</p>
        )}
      </div>
    </article>
  )
}

const Admin = () => {
  const { currentUser, userProfile, isAdmin, authLoading, profileLoading, profileError, refreshProfile } = useAuth()
  const { goView, VIEWS } = useApp()

  const [profiles, setProfiles] = useState([])
  const [artisans, setArtisans] = useState([])
  const [jobs, setJobs] = useState([])
  const [disputes, setDisputes] = useState([])
  const [escrows, setEscrows] = useState([])
  const [disputesError, setDisputesError] = useState('')
  const [reports, setReports] = useState([])
  const [reportsError, setReportsError] = useState('')
  const [autoRunning, setAutoRunning] = useState(false)
  const [jobsError, setJobsError] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [tab, setTab] = useState('pending')
  const [statusFilter, setStatusFilter] = useState('all')
  const [userSearch, setUserSearch] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const [data, reportRows] = await Promise.all([
        fetchAdminData(),
        listReports()
          .then((rows) => ({ rows, error: '' }))
          .catch((err) => {
            console.error('[Admin] reports load failed', err)
            return { rows: [], error: 'Reports could not load. The report database step may not be live yet.' }
          }),
      ])
      setReports(reportRows.rows)
      setReportsError(reportRows.error)
      setProfiles(data.profiles)
      setArtisans(data.artisans)
      setJobs(data.jobs || [])
      setDisputes(data.disputes || [])
      setEscrows(data.escrows || [])
      setDisputesError(data.disputesError || '')
      setJobsError(data.jobsError || '')
    } catch (err) {
      console.error('[Admin] load failed', err)
      setLoadError('The admin data could not load. Check your network then try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Data loads only for a confirmed admin. A normal account never
  // triggers these queries. The database blocks them in any case.
  useEffect(() => {
    if (isAdmin) load()
  }, [isAdmin, load])

  const pendingArtisans = useMemo(
    () => artisans.filter((artisan) => artisan.status === 'pending'),
    [artisans],
  )
  const filteredArtisans = useMemo(
    () => (statusFilter === 'all' ? artisans : artisans.filter((a) => a.status === statusFilter)),
    [artisans, statusFilter],
  )
  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase()
    if (!query) return profiles
    return profiles.filter((profile) =>
      [profile.fullName, profile.email, profile.phone]
        .some((field) => (field || '').toLowerCase().includes(query)),
    )
  }, [profiles, userSearch])

  const counts = useMemo(() => ({
    users: profiles.length,
    pending: pendingArtisans.length,
    approved: artisans.filter((a) => a.status === 'approved').length,
    suspended: profiles.filter((p) => p.suspended).length,
    jobs: jobs.length,
    awaitingQuote: jobs.filter((j) => j.status === 'pending_quote').length,
    openDisputes: disputes.filter((d) => !['resolved', 'fix_accepted'].includes(d.status)).length,
    openReports: reports.filter((r) => ['open', 'reviewing'].includes(r.status)).length,
    escrowLocked: escrows
      .filter((e) => ['paid_locked', 'disputed'].includes(e.status))
      .reduce((sum, e) => sum + e.amount, 0),
  }), [profiles, artisans, pendingArtisans, jobs, disputes, escrows, reports])

  const handleAutoRelease = async () => {
    if (autoRunning) return
    setAutoRunning(true)
    try {
      const released = await runAutoRelease()
      toast.success(released > 0 ? `${released} job payment released` : 'No expired job to release')
      await load()
    } catch (err) {
      console.error('[Admin] auto release failed', err)
      toast.error(err?.message || 'Auto release did not run. Please try again.')
    } finally {
      setAutoRunning(false)
    }
  }

  const runConfirm = async () => {
    if (!confirm || saving) return
    setSaving(true)
    try {
      await confirm.run()
      toast.success(confirm.successMessage)
      setConfirm(null)
      await load()
    } catch (err) {
      console.error('[Admin] action failed', err)
      toast.error(err?.message || 'That change did not save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const askStatusChange = (artisan, status) => {
    const name = artisan.fullName || 'This artisan'
    const approving = status === 'approved'
    setConfirm({
      title: approving ? 'Approve this artisan?' : 'Reject this artisan?',
      body: approving
        ? `${name} will appear in the public services list. Homeowners will be able to find this artisan.`
        : `${name} will not appear in the public services list. You can approve this artisan later.`,
      actionLabel: approving ? 'Yes, approve' : 'Yes, reject',
      danger: !approving,
      successMessage: approving ? 'Artisan approved' : 'Artisan rejected',
      run: () => setProviderStatus(artisan, status),
    })
  }

  const askSuspendChange = (profile) => {
    const suspending = !profile.suspended
    const name = profile.fullName || 'This user'
    setConfirm({
      title: suspending ? 'Suspend this user?' : 'Remove this suspension?',
      body: suspending
        ? `${name} will be marked as suspended. You can remove the suspension at any time.`
        : `${name} will be marked as active again.`,
      actionLabel: suspending ? 'Yes, suspend' : 'Yes, unsuspend',
      danger: suspending,
      successMessage: suspending ? 'User suspended' : 'Suspension removed',
      run: () => setUserSuspended(profile.id, suspending),
    })
  }

  if (authLoading || profileLoading) {
    return (
      <AppShell>
        <PageHeader title="Admin Panel" onBack backView={VIEWS.ACCOUNT} />
        <div className="px-content py-16 flex flex-col items-center text-center gap-3">
          <Spinner size="md" />
          <p className="text-sm text-ink-3">Checking your account...</p>
        </div>
      </AppShell>
    )
  }

  if (currentUser && !userProfile) {
    return (
      <AppShell>
        <PageHeader title="Admin Panel" onBack backView={VIEWS.ACCOUNT} />
        <div className="px-content py-16 flex flex-col items-center text-center">
          <span className="w-14 h-14 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-danger">
            <ShieldAlert size={26} />
          </span>
          <h2 className="text-lg font-bold text-ink mt-4">Profile could not load</h2>
          <p className="text-sm text-ink-3 mt-1 mb-6">
            {profileError || 'Your profile could not load. Check your network then try again.'}
          </p>
          <button onClick={() => refreshProfile()} className="btn-primary px-8">Try again</button>
        </div>
      </AppShell>
    )
  }

  if (!currentUser) {
    return (
      <AppShell>
        <PageHeader title="Admin Panel" />
        <div className="px-content py-16 flex flex-col items-center text-center">
          <span className="w-14 h-14 rounded-full bg-surface border border-border flex items-center justify-center text-ink-3">
            <ShieldAlert size={26} />
          </span>
          <h2 className="text-lg font-bold text-ink mt-4">Sign in first</h2>
          <p className="text-sm text-ink-3 mt-1 mb-6">Sign in with the admin account to open this page.</p>
          <button onClick={() => goView(VIEWS.AUTH)} className="btn-primary px-8">Sign In</button>
        </div>
      </AppShell>
    )
  }

  if (!isAdmin) {
    return (
      <AppShell>
        <PageHeader title="Admin Panel" onBack backView={VIEWS.ACCOUNT} />
        <div className="px-content py-16 flex flex-col items-center text-center">
          <span className="w-14 h-14 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-danger">
            <ShieldAlert size={26} />
          </span>
          <h2 className="text-lg font-bold text-ink mt-4">Admin only</h2>
          <p className="text-sm text-ink-3 mt-1 mb-6">
            This page is for the Fix9ja admin. Your account does not have admin access.
          </p>
          <button onClick={() => goView(VIEWS.HOME)} className="btn-primary px-8">Go to Home</button>
        </div>
      </AppShell>
    )
  }

  const artisanCard = (artisan) => (
    <article key={artisan.id} className="card p-4">
      <div className="flex items-start gap-3">
        <Avatar src={artisan.photoURL} name={artisan.fullName} size="lg" />
        <div className="flex-1 min-w-0">
          <h3 className="text-md font-bold text-ink leading-tight">{artisan.fullName || 'No name yet'}</h3>
          <p className="text-sm font-semibold text-brand mt-0.5">{artisan.skill || 'Skill not stated'}</p>
          <p className="text-xs text-ink-3 mt-0.5">
            {[artisan.state, artisan.serviceArea].filter(Boolean).join(' · ') || 'Area not stated'}
          </p>
        </div>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${STATUS_STYLES[artisan.status] || STATUS_STYLES.pending}`}>
          {STATUS_LABELS[artisan.status] || artisan.status}
        </span>
      </div>

      {artisan.bio && <p className="text-sm text-ink-2 mt-3 leading-relaxed">{artisan.bio}</p>}

      <div className="flex flex-col gap-1.5 mt-3">
        {artisan.yearsExperience !== null && artisan.yearsExperience !== undefined && (
          <DetailRow icon={Briefcase}>
            {artisan.yearsExperience} {Number(artisan.yearsExperience) === 1 ? 'year' : 'years'} of experience
          </DetailRow>
        )}
        {artisan.phone && (
          <DetailRow icon={Phone}>
            <a href={`tel:${artisan.phone}`} className="font-semibold text-brand">{formatPhone(artisan.phone)}</a>
          </DetailRow>
        )}
        {artisan.email && (
          <DetailRow icon={Mail}>
            <a href={`mailto:${artisan.email}`} className="font-semibold text-brand break-all">{artisan.email}</a>
          </DetailRow>
        )}
        <DetailRow icon={CalendarDays}>
          Joined {formatDate(artisan.profileCreatedAt || artisan.createdAt) || 'date not stated'}
        </DetailRow>
      </div>

      <div className="flex gap-3 mt-4">
        {artisan.status !== 'approved' && (
          <button onClick={() => askStatusChange(artisan, 'approved')} className="btn-primary flex-1 py-3">
            <Check size={17} /> Approve
          </button>
        )}
        {artisan.status === 'pending' && (
          <button onClick={() => askStatusChange(artisan, 'rejected')} className="btn-outline flex-1 py-3 !text-danger !border-red-200">
            <X size={17} /> Reject
          </button>
        )}
        {artisan.status === 'approved' && (
          <button onClick={() => askStatusChange(artisan, 'rejected')} className="btn-outline flex-1 py-3 !text-danger !border-red-200">
            <X size={17} /> Remove approval
          </button>
        )}
      </div>
    </article>
  )

  const userCard = (profile) => {
    const isSelf = profile.id === currentUser.id
    return (
      <article key={profile.id} className="card p-4">
        <div className="flex items-start gap-3">
          <Avatar src={profile.photoURL} name={profile.fullName} size="lg" />
          <div className="flex-1 min-w-0">
            <h3 className="text-md font-bold text-ink leading-tight">{profile.fullName || 'No name yet'}</h3>
            <p className="text-sm text-ink-3 break-all">{profile.email || 'Email not stated'}</p>
            <p className="text-xs text-ink-3 mt-0.5">
              {[profile.phone ? formatPhone(profile.phone) : '', profile.state].filter(Boolean).join(' · ') || 'Phone not stated'}
            </p>
          </div>
          {profile.suspended && (
            <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-red-50 text-danger border-red-200 flex-shrink-0">
              Suspended
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mt-3">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-navy text-white">
            {ROLE_LABELS[profile.role] || profile.role}
          </span>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface border border-border text-ink-2">
            {profile.activeMode === 'artisan' ? 'Artisan mode' : 'Homeowner mode'}
          </span>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface border border-border text-ink-2">
            KYC: {profile.kycStatus || 'none'}
          </span>
        </div>

        <div className="mt-3">
          <DetailRow icon={CalendarDays}>Joined {formatDate(profile.createdAt) || 'date not stated'}</DetailRow>
        </div>

        {isSelf ? (
          <p className="text-xs font-semibold text-ink-3 bg-surface border border-border rounded-xl px-3 py-2.5 mt-4">
            This is your account. You cannot suspend yourself.
          </p>
        ) : (
          <button
            onClick={() => askSuspendChange(profile)}
            className={`w-full mt-4 py-3 ${profile.suspended ? 'btn-primary' : 'btn-outline !text-danger !border-red-200'}`}
          >
            {profile.suspended ? 'Remove suspension' : 'Suspend user'}
          </button>
        )}
      </article>
    )
  }

  const tabs = [
    { id: 'pending', label: 'Pending', badge: counts.pending },
    { id: 'artisans', label: 'Artisans', badge: artisans.length },
    { id: 'users', label: 'Users', badge: counts.users },
    { id: 'jobs', label: 'Jobs', badge: counts.jobs },
    { id: 'disputes', label: 'Disputes', badge: counts.openDisputes },
    { id: 'reports', label: 'Reports', badge: counts.openReports },
  ]

  return (
    <AppShell>
      <PageHeader
        title="Admin Panel"
        subtitle="Approve artisans. Manage users. Watch jobs."
        onBack
        backView={VIEWS.ACCOUNT}
        right={(
          <button
            type="button"
            onClick={load}
            disabled={loading}
            aria-label="Refresh admin data"
            className="w-11 h-11 flex items-center justify-center rounded-full text-ink-2 hover:bg-black/5 disabled:opacity-50"
          >
            <RefreshCw size={19} className={loading ? 'animate-spin' : ''} />
          </button>
        )}
      />

      <div className="px-content pt-4 pb-8 flex flex-col gap-6 lg:max-w-3xl">
        <section aria-label="Overview">
          <h2 className="section-title">Overview</h2>
          {loading && profiles.length === 0 && artisans.length === 0 ? (
            <div className="card p-8 flex flex-col items-center gap-3 text-center">
              <Spinner size="md" />
              <p className="text-sm text-ink-3">Loading real counts from Supabase...</p>
            </div>
          ) : loadError ? (
            <div className="card p-6 text-center">
              <p className="text-sm font-semibold text-danger">{loadError}</p>
              <button onClick={load} className="btn-primary px-8 py-3 mt-4">Try again</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <StatCard icon={Users} label="Total users" value={counts.users} tone="bg-surface text-navy border border-border" />
              <StatCard icon={Clock} label="Pending artisans" value={counts.pending} tone="bg-amber/10 text-amber" />
              <StatCard icon={BadgeCheck} label="Approved artisans" value={counts.approved} tone="bg-green-lt text-brand" />
              <StatCard icon={UserX} label="Suspended users" value={counts.suspended} tone="bg-red-50 text-danger" />
              <StatCard icon={ClipboardList} label="Total jobs" value={counts.jobs} tone="bg-surface text-navy border border-border" />
              <StatCard icon={Clock} label="Jobs awaiting quote" value={counts.awaitingQuote} tone="bg-amber/10 text-amber" />
              <StatCard icon={ShieldAlert} label="Open disputes" value={counts.openDisputes} tone="bg-red-50 text-danger" />
              <StatCard icon={ClipboardList} label="Escrow locked" value={formatNaira(counts.escrowLocked)} tone="bg-surface text-navy border border-border" />
              <StatCard icon={ShieldAlert} label="Open reports" value={counts.openReports} tone="bg-red-50 text-danger" />
            </div>
          )}
        </section>

        {!loadError && (
          <>
            <div className="flex bg-white border border-border rounded-full p-1 overflow-x-auto scroll-smooth-x" role="tablist" aria-label="Admin sections">
              {tabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex-1 flex-shrink-0 px-3 min-h-[44px] rounded-full text-sm font-bold transition-colors ${
                    tab === item.id ? 'bg-navy text-white' : 'text-ink-3'
                  }`}
                >
                  {item.label}
                  <span className={`ml-1.5 text-xs font-extrabold ${tab === item.id ? 'text-orange' : 'text-ink-4'}`}>
                    {item.badge}
                  </span>
                </button>
              ))}
            </div>

            {tab === 'pending' && (
              <section aria-label="Pending artisans">
                <h2 className="section-title">Waiting for approval</h2>
                {loading && artisans.length === 0 ? (
                  <div className="card p-8 flex justify-center"><Spinner size="md" /></div>
                ) : pendingArtisans.length === 0 ? (
                  <div className="card p-8 text-center">
                    <span className="inline-flex w-12 h-12 rounded-full bg-green-lt text-brand items-center justify-center">
                      <BadgeCheck size={24} />
                    </span>
                    <h3 className="text-md font-bold text-ink mt-3">No pending artisans</h3>
                    <p className="text-sm text-ink-3 mt-1">New artisan signups will show here for your approval.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">{pendingArtisans.map(artisanCard)}</div>
                )}
              </section>
            )}

            {tab === 'artisans' && (
              <section aria-label="All artisans">
                <h2 className="section-title">All artisans</h2>
                <div className="flex gap-2 overflow-x-auto scroll-smooth-x pb-1 mb-3 -mx-content px-content">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'pending', label: 'Pending' },
                    { id: 'approved', label: 'Approved' },
                    { id: 'rejected', label: 'Rejected' },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setStatusFilter(chip.id)}
                      aria-pressed={statusFilter === chip.id}
                      className={`flex-shrink-0 min-h-[40px] px-4 rounded-full text-sm font-bold border transition-colors ${
                        statusFilter === chip.id
                          ? 'bg-brand text-white border-brand'
                          : 'bg-white text-ink-2 border-border'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                {loading && artisans.length === 0 ? (
                  <div className="card p-8 flex justify-center"><Spinner size="md" /></div>
                ) : filteredArtisans.length === 0 ? (
                  <div className="card p-8 text-center">
                    <h3 className="text-md font-bold text-ink">No artisans here</h3>
                    <p className="text-sm text-ink-3 mt-1">
                      {statusFilter === 'all'
                        ? 'No one has set up an artisan profile yet.'
                        : `No ${STATUS_LABELS[statusFilter].toLowerCase()} artisans right now.`}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">{filteredArtisans.map(artisanCard)}</div>
                )}
              </section>
            )}

            {tab === 'jobs' && (
              <section aria-label="All jobs">
                <h2 className="section-title">All jobs</h2>
                <p className="text-sm text-ink-3 mb-3 leading-relaxed">
                  Read only for now. Open a job chat from the chats page if you are part of the job.
                </p>
                {jobsError ? (
                  <div className="card p-8 text-center">
                    <h3 className="text-md font-bold text-ink">Jobs could not load</h3>
                    <p className="text-sm text-ink-3 mt-1">
                      The booking database step may not be live yet.
                    </p>
                  </div>
                ) : jobs.length === 0 ? (
                  <div className="card p-8 text-center">
                    <span className="inline-flex w-12 h-12 rounded-full bg-green-lt text-brand items-center justify-center">
                      <ClipboardList size={24} />
                    </span>
                    <h3 className="text-md font-bold text-ink mt-3">No jobs yet</h3>
                    <p className="text-sm text-ink-3 mt-1">Booking requests will show here.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {jobs.map((job) => (
                      <article key={job.id} className="card p-4 flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-bold text-ink truncate">{job.skill || 'Service Request'}</p>
                          <JobStatusBadge status={job.status} />
                        </div>
                        <p className="text-sm text-ink-2">
                          {job.homeownerName} booked {job.artisanName}
                        </p>
                        <p className="text-xs text-ink-3 leading-relaxed">{job.description}</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-3">
                          <span>{job.scheduledDate ? formatDate(`${job.scheduledDate}T00:00:00`) : ''}</span>
                          <span>{[job.area, job.state].filter(Boolean).join(', ')}</span>
                          {job.quoteAmount !== null && job.quoteAmount !== undefined && (
                            <span className="font-bold text-brand">Quote {formatNaira(job.quoteAmount)}</span>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'disputes' && (
              <section aria-label="Disputes">
                <h2 className="section-title">Disputes</h2>
                <p className="text-sm text-ink-3 mb-3 leading-relaxed">
                  Escrow stays locked while a dispute is open. Read both sides plus photos before you decide.
                </p>
                <button type="button" onClick={handleAutoRelease} disabled={autoRunning} className="btn-outline w-full py-3 mb-4">
                  {autoRunning ? <Spinner size="sm" /> : 'Run Auto Release for Expired Jobs'}
                </button>
                {disputesError ? (
                  <div className="card p-8 text-center">
                    <h3 className="text-md font-bold text-ink">Disputes could not load</h3>
                    <p className="text-sm text-ink-3 mt-1">The wallet database step may not be live yet.</p>
                  </div>
                ) : disputes.length === 0 ? (
                  <div className="card p-8 text-center">
                    <span className="inline-flex w-12 h-12 rounded-full bg-green-lt text-brand items-center justify-center">
                      <BadgeCheck size={24} />
                    </span>
                    <h3 className="text-md font-bold text-ink mt-3">No disputes yet</h3>
                    <p className="text-sm text-ink-3 mt-1">Disputes will show here when a homeowner opens one.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {disputes.map((dispute) => (
                      <DisputeCard
                        key={dispute.id}
                        dispute={dispute}
                        job={jobs.find((j) => j.id === dispute.jobId) || null}
                        escrow={escrows.find((e) => e.jobId === dispute.jobId) || null}
                        onResolved={load}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'reports' && (
              <section aria-label="Reports">
                <h2 className="section-title">Reports</h2>
                <p className="text-sm text-ink-3 mb-3 leading-relaxed">
                  Newest first. The reported user does not see the report. Read the details plus job before you decide.
                </p>
                {reportsError ? (
                  <div className="card p-8 text-center">
                    <h3 className="text-md font-bold text-ink">Reports could not load</h3>
                    <p className="text-sm text-ink-3 mt-1">{reportsError}</p>
                  </div>
                ) : reports.length === 0 ? (
                  <div className="card p-8 text-center">
                    <span className="inline-flex w-12 h-12 rounded-full bg-green-lt text-brand items-center justify-center">
                      <BadgeCheck size={24} />
                    </span>
                    <h3 className="text-md font-bold text-ink mt-3">No reports yet</h3>
                    <p className="text-sm text-ink-3 mt-1">User reports will show here for your review.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {reports.map((report) => (
                      <ReportCard
                        key={report.id}
                        report={report}
                        reporter={profiles.find((p) => p.id === report.reporterId) || null}
                        reported={profiles.find((p) => p.id === report.reportedId) || null}
                        job={jobs.find((j) => j.id === report.jobId) || null}
                        onUpdated={load}
                        onSuspend={askSuspendChange}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'users' && (
              <section aria-label="All users">
                <h2 className="section-title">All users</h2>
                <label className="relative block mb-3">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-4" />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(event) => setUserSearch(event.target.value)}
                    placeholder="Search name, email or phone"
                    className="input-field !rounded-full !pl-11"
                    aria-label="Search users by name, email or phone"
                  />
                </label>
                {loading && profiles.length === 0 ? (
                  <div className="card p-8 flex justify-center"><Spinner size="md" /></div>
                ) : filteredUsers.length === 0 ? (
                  <div className="card p-8 text-center">
                    <h3 className="text-md font-bold text-ink">No users found</h3>
                    <p className="text-sm text-ink-3 mt-1">
                      {userSearch.trim()
                        ? 'No user matches that search. Try another name, email or phone number.'
                        : 'No user accounts exist yet.'}
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">{filteredUsers.map(userCard)}</div>
                )}
              </section>
            )}
          </>
        )}
      </div>

      <Modal
        open={Boolean(confirm)}
        onClose={() => { if (!saving) setConfirm(null) }}
        title={confirm?.title || ''}
        showHandle
      >
        <p className="text-sm text-ink-2 mb-5">{confirm?.body}</p>
        <div className="flex flex-col gap-3">
          <button
            onClick={runConfirm}
            disabled={saving}
            className={`w-full py-3.5 ${confirm?.danger ? 'btn-danger' : 'btn-primary'}`}
          >
            {saving ? <Spinner size="sm" color="white" /> : confirm?.actionLabel}
          </button>
          <button onClick={() => setConfirm(null)} disabled={saving} className="btn-outline w-full py-3">
            Cancel
          </button>
        </div>
      </Modal>
    </AppShell>
  )
}

export default Admin
