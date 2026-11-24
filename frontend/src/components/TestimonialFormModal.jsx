import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Star, CheckCircle, Loader2, BadgeCheck } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { testimonialsApi } from '../api/testimonials'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

async function sha256Hex(text) {
  // crypto.subtle only exists on HTTPS / localhost; skip the preview elsewhere.
  if (!window.crypto?.subtle) return null
  const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Looks up the Gravatar photo for an email while the user types.
 * status: 'idle' | 'loading' | 'found' | 'none'
 */
function useGravatar(email) {
  const [state, setState] = useState({ status: 'idle', url: null })

  useEffect(() => {
    const clean = email.trim().toLowerCase()
    if (!EMAIL_RE.test(clean)) { setState({ status: 'idle', url: null }); return }

    let cancelled = false
    setState((s) => ({ ...s, status: 'loading' }))
    const timer = setTimeout(async () => {
      const hash = await sha256Hex(clean)
      if (cancelled) return
      if (!hash) { setState({ status: 'none', url: null }); return }
      const url = `https://gravatar.com/avatar/${hash}?s=160&d=404`
      const img = new Image()
      img.onload = () => !cancelled && setState({ status: 'found', url })
      img.onerror = () => !cancelled && setState({ status: 'none', url: null })
      img.src = url
    }, 500)

    return () => { cancelled = true; clearTimeout(timer) }
  }, [email])

  return state
}

/* ── Google Identity Services ("Continue with Google") ────────────────────── */
let gisPromise = null
function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = 'https://accounts.google.com/gsi/client'
      s.async = true
      s.onload = resolve
      s.onerror = () => { gisPromise = null; reject(new Error('Google script failed to load')) }
      document.head.appendChild(s)
    })
  }
  return gisPromise
}

/** Read (not verify) the ID token payload for display; the backend verifies it. */
function decodeJwt(token) {
  const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const json = decodeURIComponent(
    atob(b64).split('').map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
  )
  return JSON.parse(json)
}

function GoogleButton({ clientId, onSignedIn }) {
  const ref = useRef(null)
  const [failed, setFailed] = useState(false)
  const cb = useRef(onSignedIn)
  cb.current = onSignedIn

  useEffect(() => {
    let cancelled = false
    loadGoogleScript()
      .then(() => {
        if (cancelled || !ref.current) return
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (res) => {
            try {
              const p = decodeJwt(res.credential)
              cb.current({ credential: res.credential, name: p.name, email: p.email, picture: p.picture })
            } catch { setFailed(true) }
          },
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
        })
        window.google.accounts.id.renderButton(ref.current, {
          type: 'standard', theme: 'outline', size: 'large', shape: 'pill',
          text: 'continue_with', logo_alignment: 'center',
          width: Math.min(400, Math.max(200, ref.current.offsetWidth || 320)),
        })
      })
      .catch(() => !cancelled && setFailed(true))
    return () => { cancelled = true }
  }, [clientId])

  if (failed) return null
  return <div ref={ref} className="w-full flex justify-center min-h-[44px]" />
}

function initials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export default function TestimonialFormModal({ onClose }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({ name: '', email: '', location: '', rating: 5, message: '' })
  const [googleUser, setGoogleUser] = useState(null)
  const gravatar = useGravatar(googleUser ? '' : form.email)
  const { data: formConfig } = useQuery({
    queryKey: ['testimonial-form-config'],
    queryFn: testimonialsApi.config,
    staleTime: 60 * 60 * 1000,
  })
  const googleClientId = formConfig?.google_client_id

  const onGoogleSignIn = (u) => {
    setGoogleUser(u)
    setForm((f) => ({ ...f, name: f.name.trim() ? f.name : (u.name || ''), email: u.email || '' }))
  }
  const [hover, setHover] = useState(0)
  const [submitted, setSubmitted] = useState(false)

  const mutation = useMutation({
    mutationFn: () => {
      const { email, ...rest } = form
      return testimonialsApi.create(
        googleUser ? { ...rest, google_credential: googleUser.credential } : { ...rest, email },
      )
    },
    onError: (err) => {
      // Google tokens last ~1 hour; if it expired, let them sign in again.
      if (googleUser && err?.response?.status === 400) setGoogleUser(null)
    },
    onSuccess: () => {
      setSubmitted(true)
      qc.invalidateQueries({ queryKey: ['testimonials'] })
    },
  })

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  const emailValid = EMAIL_RE.test(form.email.trim())
  const canSubmit = form.name.trim().length >= 2 && (googleUser || emailValid) && form.message.trim().length >= 10

  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          key="modal"
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
          onClick={(e) => e.stopPropagation()}
          className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="bg-green-950 px-8 py-6 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl text-white font-semibold">Share Your Experience</h2>
              <p className="font-sans text-xs text-white/60 mt-0.5">Your review will appear after approval</p>
            </div>
            <button onClick={onClose} className="text-white/50 hover:text-white transition-colors">
              <X size={20} />
            </button>
          </div>

          {submitted ? (
            <div className="px-8 py-14 text-center">
              <CheckCircle size={48} className="text-green-600 mx-auto mb-4" />
              <h3 className="font-serif text-xl font-semibold text-gray-900 mb-2">Thank You!</h3>
              <p className="font-sans text-sm text-gray-500 leading-relaxed max-w-xs mx-auto">
                Your review has been submitted and is awaiting approval. We appreciate your feedback!
              </p>
              <button
                onClick={onClose}
                className="mt-6 px-6 py-2.5 bg-green-700 text-white font-sans text-sm font-semibold rounded-xl hover:bg-green-800 transition-colors"
              >
                Close
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => { e.preventDefault(); if (canSubmit) mutation.mutate() }}
              className="px-8 py-7 space-y-5"
            >
              {/* Star rating */}
              <div>
                <label className="font-sans text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
                  Your Rating *
                </label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onMouseEnter={() => setHover(n)}
                      onMouseLeave={() => setHover(0)}
                      onClick={() => setForm((f) => ({ ...f, rating: n }))}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        size={28}
                        className={`transition-colors ${
                          n <= (hover || form.rating) ? 'text-gold fill-gold' : 'text-gray-200 fill-gray-200'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="font-sans text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={set('name')}
                  placeholder="Your name"
                  required
                  className="w-full px-4 py-2.5 font-sans text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition"
                />
              </div>

              {/* Email + profile photo */}
              <div>
                <label className="font-sans text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1.5">
                  {googleUser ? 'Signed in with Google' : 'Email *'}
                </label>

                {googleUser ? (
                  <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50/60 px-3 py-2.5">
                    {googleUser.picture ? (
                      <img src={googleUser.picture} alt="Your Google profile photo" referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover ring-2 ring-gold/50 flex-shrink-0" />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-green-950 text-gold flex items-center justify-center font-sans text-sm font-semibold flex-shrink-0">
                        {initials(form.name)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-sans text-sm font-semibold text-gray-900 truncate flex items-center gap-1">
                        {googleUser.name || form.name} <BadgeCheck size={14} className="text-green-600 flex-shrink-0" />
                      </p>
                      <p className="font-sans text-xs text-gray-500 truncate">{googleUser.email}</p>
                    </div>
                    <button type="button" onClick={() => { setGoogleUser(null); setForm((f) => ({ ...f, email: '' })) }}
                      className="font-sans text-xs font-semibold text-green-700 hover:text-green-900 flex-shrink-0">
                      Change
                    </button>
                  </div>
                ) : (
                  <>
                    {googleClientId && (
                      <>
                        <GoogleButton clientId={googleClientId} onSignedIn={onGoogleSignIn} />
                        <p className="font-sans text-[11px] text-gray-400 text-center mt-1.5">Use your Google photo &amp; skip typing</p>
                        <div className="flex items-center gap-3 my-3">
                          <span className="h-px flex-1 bg-gray-200" />
                          <span className="font-sans text-[11px] uppercase tracking-wider text-gray-400">or enter your email</span>
                          <span className="h-px flex-1 bg-gray-200" />
                        </div>
                      </>
                    )}
                    <div className="flex items-center gap-3">
                      <div className="relative w-11 h-11 flex-shrink-0">
                        {gravatar.status === 'found' ? (
                          <img src={gravatar.url} alt="Your profile photo"
                            className="w-11 h-11 rounded-full object-cover ring-2 ring-gold/50" />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-green-950 text-gold flex items-center justify-center font-sans text-sm font-semibold">
                            {gravatar.status === 'loading'
                              ? <Loader2 size={16} className="animate-spin" />
                              : initials(form.name)}
                          </div>
                        )}
                      </div>
                      <input
                        type="email"
                        value={form.email}
                        onChange={set('email')}
                        placeholder="you@example.com"
                        autoComplete="email"
                        className="w-full px-4 py-2.5 font-sans text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition"
                      />
                    </div>
                    <p className="font-sans text-xs mt-1 text-gray-400">
                      {form.email && !emailValid && <span className="text-red-400">Enter a valid email address. </span>}
                      {gravatar.status === 'found' && <span className="text-green-600">We found your profile photo. </span>}
                      {gravatar.status === 'none' && (googleClientId
                        ? 'No photo found for this email. Continue with Google to use your Google photo. '
                        : 'No photo found, so your initials will be shown. ')}
                    </p>
                  </>
                )}
                <p className="font-sans text-xs mt-1 text-gray-400">Your email is never shown publicly.</p>
              </div>

              {/* Location */}
              <div>
                <label className="font-sans text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1.5">
                  Location <span className="text-gray-400 normal-case font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={set('location')}
                  placeholder="e.g. London, UK"
                  className="w-full px-4 py-2.5 font-sans text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition"
                />
              </div>

              {/* Message */}
              <div>
                <label className="font-sans text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1.5">
                  Your Review *
                </label>
                <textarea
                  value={form.message}
                  onChange={set('message')}
                  rows={4}
                  placeholder="Tell us about your safari experience…"
                  required
                  className="w-full px-4 py-2.5 font-sans text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/30 focus:border-green-500 transition resize-none"
                />
                <p className={`font-sans text-xs mt-1 ${form.message.length < 10 && form.message.length > 0 ? 'text-red-400' : 'text-gray-400'}`}>
                  {form.message.length < 10 ? `${10 - form.message.length} more characters needed` : `${form.message.length} characters`}
                </p>
              </div>

              {mutation.isError && (
                <p className="font-sans text-xs text-red-500">
                  {mutation.error?.response?.data?.detail || 'Something went wrong. Please try again.'}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 font-sans text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!canSubmit || mutation.isPending}
                  className="flex-1 py-2.5 bg-green-700 hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-sans text-sm font-semibold rounded-xl transition-colors"
                >
                  {mutation.isPending ? 'Submitting…' : 'Submit Review'}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
