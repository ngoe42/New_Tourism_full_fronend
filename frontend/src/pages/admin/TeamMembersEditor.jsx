import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, CheckCircle, AlertCircle, Plus, Trash2, Upload, RotateCcw, Users } from 'lucide-react'
import { settingsApi } from '../../api/settings'
import apiClient from '../../api/client'
import { resolveImageUrl } from '../../utils/imageUrl'
import extractError from '../../utils/extractError'
import { resolveTeam, initials } from '../../utils/team'

const MAX_MEMBERS = 12
const blank = () => ({ name: '', role: '', bio: '', image: null })

function MemberCard({ member, index, total, onChange, onRemove, onMove }) {
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const [confirm, setConfirm] = useState(false)

  const set = (key) => (e) => onChange({ ...member, [key]: e.target.value })

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await apiClient.post('/media/upload', fd, { headers: { 'Content-Type': undefined }, timeout: 60000 })
      onChange({ ...member, image: res.data.url })
    } catch (err) {
      setError(extractError(err, 'Upload failed'))
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const input = 'w-full rounded-lg border border-gray-200 px-3 py-2 font-sans text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-800/20 focus:border-green-800'

  return (
    <div className="p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="font-sans text-xs font-semibold text-gray-400 uppercase tracking-wider">Member {index + 1}</span>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} title="Move up"
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent">
            <ArrowUp size={14} />
          </button>
          <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} title="Move down"
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent">
            <ArrowDown size={14} />
          </button>
          {!confirm ? (
            <button type="button" onClick={() => setConfirm(true)} title="Remove member"
              className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50">
              <Trash2 size={14} />
            </button>
          ) : (
            <span className="flex items-center gap-1.5 ml-1">
              <button type="button" onClick={onRemove} className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-sans text-xs font-semibold rounded-lg">Remove</button>
              <button type="button" onClick={() => setConfirm(false)} className="px-2.5 py-1 border border-gray-200 text-gray-600 font-sans text-xs rounded-lg hover:bg-gray-50">Cancel</button>
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-5">
        {/* Photo */}
        <div className="flex sm:flex-col items-center gap-3 sm:w-32 flex-shrink-0">
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl overflow-hidden bg-gradient-to-br from-green-800 to-green-950 relative flex items-center justify-center flex-shrink-0">
            <span className="font-serif text-2xl font-semibold text-gold">{initials(member.name) || '?'}</span>
            {member.image && (
              <img src={resolveImageUrl(member.image)} alt="" className="absolute inset-0 w-full h-full object-cover"
                onError={(e) => { e.currentTarget.style.display = 'none' }} />
            )}
          </div>
          <div className="flex sm:flex-col gap-2 w-full">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-green-950 hover:bg-green-800 disabled:opacity-60 text-white font-sans text-xs font-semibold rounded-lg">
              <Upload size={12} /> {uploading ? 'Uploading…' : member.image ? 'Replace' : 'Upload photo'}
            </button>
            {member.image && (
              <button type="button" onClick={() => onChange({ ...member, image: null })}
                className="px-3 py-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 font-sans text-xs font-medium rounded-lg">
                Remove photo
              </button>
            )}
          </div>
          {error && <p className="font-sans text-[11px] text-red-500">{error}</p>}
        </div>

        {/* Text */}
        <div className="flex-1 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="font-sans text-xs font-medium text-gray-600">Name *</span>
              <input value={member.name} onChange={set('name')} maxLength={120} placeholder="e.g. Nelson Mwangi" className={`${input} mt-1`} />
            </label>
            <label className="block">
              <span className="font-sans text-xs font-medium text-gray-600">Role / title</span>
              <input value={member.role} onChange={set('role')} maxLength={160} placeholder="e.g. Founder & Lead Safari Specialist" className={`${input} mt-1`} />
            </label>
          </div>
          <label className="block">
            <span className="font-sans text-xs font-medium text-gray-600">Biography</span>
            <textarea value={member.bio} onChange={set('bio')} maxLength={1500} rows={5} placeholder="A short story about this person…" className={`${input} mt-1 resize-y leading-relaxed`} />
            <span className="block text-right font-sans text-[10px] text-gray-400">{member.bio.length}/1500</span>
          </label>
        </div>
      </div>
    </div>
  )
}

export default function TeamMembersEditor({ settings, onSaved }) {
  const [members, setMembers] = useState(() => resolveTeam(settings).map((m) => ({ ...blank(), ...m })))
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState(null) // { ok: bool, msg }

  // Load the server copy once settings arrive, unless the admin is mid-edit.
  useEffect(() => {
    if (!dirty && settings) setMembers(resolveTeam(settings).map((m) => ({ ...blank(), ...m })))
  }, [settings]) // eslint-disable-line react-hooks/exhaustive-deps

  const update = (next) => { setMembers(next); setDirty(true); setStatus(null) }
  const change = (i) => (m) => update(members.map((x, j) => (j === i ? m : x)))
  const remove = (i) => () => update(members.filter((_, j) => j !== i))
  const move = (i) => (dir) => {
    const next = [...members]
    const j = i + dir
    ;[next[i], next[j]] = [next[j], next[i]]
    update(next)
  }

  const save = async () => {
    const cleaned = members.map((m) => ({ ...m, name: m.name.trim(), role: m.role.trim(), bio: m.bio.trim() }))
    if (cleaned.length === 0) {
      setStatus({ ok: false, msg: 'Add at least one member.' })
      return
    }
    if (cleaned.some((m) => !m.name)) {
      setStatus({ ok: false, msg: 'Every member needs a name.' })
      return
    }
    setSaving(true)
    setStatus(null)
    try {
      await settingsApi.update({ about_team: cleaned })
      setDirty(false)
      setStatus({ ok: true, msg: 'Team saved — the About page is updated.' })
      onSaved()
    } catch (err) {
      setStatus({ ok: false, msg: extractError(err, 'Save failed') })
    } finally {
      setSaving(false)
    }
  }

  const discard = () => {
    setMembers(resolveTeam(settings).map((m) => ({ ...blank(), ...m })))
    setDirty(false)
    setStatus(null)
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
      <div className="flex items-start gap-4 p-6 border-b border-gray-100">
        <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
          <Users size={18} className="text-amber-600" />
        </div>
        <div>
          <h3 className="font-sans text-sm font-semibold text-gray-900">Team Members</h3>
          <p className="font-sans text-xs text-gray-400 mt-0.5 leading-relaxed">
            The people shown in “Our Expert Team” on the About page. Edit names, roles, biographies and photos,
            reorder them, or add new members. Photos: square or portrait, about 800×600 px.
          </p>
        </div>
      </div>

      {members.length === 0 ? (
        <p className="p-6 font-sans text-sm text-gray-400 text-center">No team members yet. Add at least one below.</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {members.map((m, i) => (
            <MemberCard key={i} member={m} index={i} total={members.length}
              onChange={change(i)} onRemove={remove(i)} onMove={move(i)} />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-t border-gray-100 bg-gray-50/60 rounded-b-2xl">
        <button type="button" onClick={() => update([...members, blank()])} disabled={members.length >= MAX_MEMBERS}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 text-gray-700 font-sans text-xs font-semibold rounded-lg">
          <Plus size={13} /> Add member
        </button>
        <div className="flex items-center gap-2">
          {status && (
            <span className={`inline-flex items-center gap-1.5 font-sans text-xs ${status.ok ? 'text-green-700' : 'text-red-500'}`}>
              {status.ok ? <CheckCircle size={13} /> : <AlertCircle size={13} />} {status.msg}
            </span>
          )}
          {dirty && (
            <button type="button" onClick={discard}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-gray-500 hover:text-gray-800 font-sans text-xs font-medium rounded-lg">
              <RotateCcw size={12} /> Discard
            </button>
          )}
          <button type="button" onClick={save} disabled={!dirty || saving}
            className="px-4 py-2 bg-green-950 hover:bg-green-800 disabled:opacity-50 text-white font-sans text-xs font-semibold rounded-lg">
            {saving ? 'Saving…' : 'Save team'}
          </button>
        </div>
      </div>
    </div>
  )
}
