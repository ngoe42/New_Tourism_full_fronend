import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Plus, Search, Pencil, Trash2, Eye, EyeOff, Star, ExternalLink, X, Save, Loader2, Upload,
  Bold, Italic, Heading2, Heading3, List, ListOrdered, Quote, Link2, FileText, ImageOff, AlertTriangle,
} from 'lucide-react'
import { blogApi } from '../../api/blog'
import apiClient from '../../api/client'
import Markdown from '../../components/Markdown'
import { resolveImageUrl } from '../../utils/imageUrl'
import extractError from '../../utils/extractError'
import { DEFAULT_CATEGORIES, categoryColor, formatPostDate } from '../../utils/blog'

const EMPTY_POST = {
  title: '', slug: '', excerpt: '', content: '', category: 'Travel Tips',
  cover_image_url: '', cover_image_alt: '', author_name: 'Nelson Tours & Safaris',
  is_published: false, is_featured: false, published_at: null,
}

const slugify = (t) =>
  t.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 200)

const wordCount = (t) => (t.match(/\w+/g) || []).length

/* ── Small UI helpers ──────────────────────────────────────────────────────── */
function Label({ children, hint }) {
  return (
    <div className="flex items-baseline justify-between mb-1.5">
      <label className="font-sans text-xs font-semibold text-gray-600 uppercase tracking-wide">{children}</label>
      {hint && <span className="font-sans text-[11px] text-gray-400">{hint}</span>}
    </div>
  )
}
const inputCls = 'w-full border border-gray-200 rounded-lg px-3 py-2 font-sans text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-600/30 focus:border-green-600 transition'

function Toggle({ checked, onChange, label, description }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="w-full flex items-center justify-between gap-3 text-left">
      <span>
        <span className="block font-sans text-sm font-semibold text-gray-800">{label}</span>
        {description && <span className="block font-sans text-xs text-gray-400">{description}</span>}
      </span>
      <span className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${checked ? 'bg-green-600' : 'bg-gray-300'}`}>
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
}

function StatusBadge({ post }) {
  return post.is_published ? (
    <span className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold px-2 py-0.5 rounded-full bg-green-50 text-green-700">
      <span className="w-1.5 h-1.5 rounded-full bg-green-500" /> Published
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" /> Draft
    </span>
  )
}

function Thumb({ url, className = '' }) {
  const [failed, setFailed] = useState(false)
  if (!url || failed) {
    return <div className={`bg-gray-100 flex items-center justify-center text-gray-300 ${className}`}><ImageOff size={18} /></div>
  }
  return <img src={resolveImageUrl(url)} alt="" onError={() => setFailed(true)} className={`object-cover ${className}`} />
}

/* ── Cover image uploader ──────────────────────────────────────────────────── */
function CoverUploader({ url, onChange }) {
  const fileRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)

  const upload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null); setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await apiClient.post('/media/upload', fd, { headers: { 'Content-Type': undefined }, timeout: 60000 })
      onChange(res.data.url)
    } catch (err) {
      setError(extractError(err, 'Upload failed'))
    } finally {
      setUploading(false); e.target.value = ''
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className={`group relative w-full aspect-[16/10] rounded-xl overflow-hidden border-2 border-dashed flex items-center justify-center transition-colors
          ${url ? 'border-transparent' : 'border-gray-200 hover:border-green-600 bg-gray-50'}`}
      >
        {uploading ? (
          <span className="flex flex-col items-center gap-2 text-green-700"><Loader2 size={24} className="animate-spin" /><span className="font-sans text-xs">Uploading…</span></span>
        ) : url ? (
          <>
            <Thumb url={url} className="absolute inset-0 w-full h-full" />
            <span className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
              <span className="opacity-0 group-hover:opacity-100 font-sans text-xs font-semibold text-white bg-black/50 px-3 py-1.5 rounded-lg transition-opacity">Change image</span>
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-1.5 text-gray-400">
            <Upload size={22} /><span className="font-sans text-xs font-medium">Upload cover image</span>
            <span className="font-sans text-[10px]">JPG, PNG, WEBP · max 10 MB</span>
          </span>
        )}
      </button>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={upload} />
      <div className="flex gap-2">
        <input
          value={url || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="…or paste an image URL"
          className={`${inputCls} text-xs`}
        />
        {url && (
          <button type="button" onClick={() => onChange('')} title="Remove image"
            className="px-2.5 text-gray-400 hover:text-red-500 border border-gray-200 rounded-lg hover:border-red-300 transition">
            <X size={14} />
          </button>
        )}
      </div>
      {error && <p className="font-sans text-xs text-red-500">{error}</p>}
    </div>
  )
}

/* ── Markdown content editor with toolbar + preview ───────────────────────── */
function ContentEditor({ value, onChange }) {
  const ref = useRef(null)
  const [tab, setTab] = useState('write')

  const apply = (kind) => {
    const el = ref.current
    if (!el) return
    const { selectionStart: s, selectionEnd: e } = el
    const selected = value.slice(s, e)
    const lineStart = value.lastIndexOf('\n', s - 1) + 1
    let next, cursorStart, cursorEnd

    const wrap = (left, right, placeholder) => {
      const text = selected || placeholder
      next = value.slice(0, s) + left + text + right + value.slice(e)
      cursorStart = s + left.length
      cursorEnd = cursorStart + text.length
    }
    const prefixLines = (prefixFn) => {
      const blockEnd = value.indexOf('\n', e) === -1 ? value.length : value.indexOf('\n', e)
      const lines = value.slice(lineStart, blockEnd).split('\n')
      const out = lines.map((l, i) => prefixFn(i) + l.replace(/^(#{2,3} |[-*] |\d+\. |> )/, '')).join('\n')
      next = value.slice(0, lineStart) + out + value.slice(blockEnd)
      cursorStart = lineStart
      cursorEnd = lineStart + out.length
    }

    switch (kind) {
      case 'bold': wrap('**', '**', 'bold text'); break
      case 'italic': wrap('*', '*', 'italic text'); break
      case 'link': {
        const text = selected || 'link text'
        next = value.slice(0, s) + `[${text}](https://)` + value.slice(e)
        cursorStart = s + text.length + 3
        cursorEnd = cursorStart + 8
        break
      }
      case 'h2': prefixLines(() => '## '); break
      case 'h3': prefixLines(() => '### '); break
      case 'ul': prefixLines(() => '- '); break
      case 'ol': prefixLines((i) => `${i + 1}. `); break
      case 'quote': prefixLines(() => '> '); break
      default: return
    }
    onChange(next)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(cursorStart, cursorEnd) })
  }

  const tools = [
    { k: 'h2', icon: Heading2, title: 'Heading' },
    { k: 'h3', icon: Heading3, title: 'Sub-heading' },
    { k: 'bold', icon: Bold, title: 'Bold (Ctrl+B)' },
    { k: 'italic', icon: Italic, title: 'Italic (Ctrl+I)' },
    { k: 'ul', icon: List, title: 'Bullet list' },
    { k: 'ol', icon: ListOrdered, title: 'Numbered list' },
    { k: 'quote', icon: Quote, title: 'Quote' },
    { k: 'link', icon: Link2, title: 'Link (Ctrl+K)' },
  ]

  const onKeyDown = (e) => {
    if (!(e.ctrlKey || e.metaKey)) return
    const map = { b: 'bold', i: 'italic', k: 'link' }
    if (map[e.key.toLowerCase()]) { e.preventDefault(); apply(map[e.key.toLowerCase()]) }
  }

  const words = wordCount(value)

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-green-600/30 focus-within:border-green-600 transition">
      <div className="flex items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-2 py-1.5">
        <div className={`flex flex-wrap gap-0.5 ${tab === 'preview' ? 'opacity-40 pointer-events-none' : ''}`}>
          {tools.map(({ k, icon: Icon, title }) => (
            <button key={k} type="button" title={title} onClick={() => apply(k)}
              className="p-1.5 rounded-md text-gray-500 hover:text-gray-900 hover:bg-white transition">
              <Icon size={15} />
            </button>
          ))}
        </div>
        <div className="flex bg-white border border-gray-200 rounded-lg p-0.5 flex-shrink-0">
          {['write', 'preview'].map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)}
              className={`font-sans text-xs font-semibold px-3 py-1 rounded-md capitalize transition ${tab === t ? 'bg-green-700 text-white' : 'text-gray-500 hover:text-gray-800'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>
      {tab === 'write' ? (
        <textarea
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          rows={18}
          placeholder={'Write your article here…\n\n## Use headings to break up sections\n\nWrite paragraphs separated by a blank line.\n\n- Bullet points\n- Work like this\n\n**Bold**, *italic* and [links](https://example.com) are supported.'}
          className="w-full px-4 py-3 font-mono text-[13px] leading-relaxed text-gray-800 focus:outline-none resize-y min-h-[320px]"
        />
      ) : (
        <div className="px-6 py-4 min-h-[320px] max-h-[600px] overflow-y-auto bg-white">
          {value.trim() ? <Markdown source={value} /> : <p className="font-sans text-sm text-gray-400 italic py-10 text-center">Nothing to preview yet.</p>}
        </div>
      )}
      <div className="flex justify-between border-t border-gray-100 bg-gray-50 px-3 py-1.5 font-sans text-[11px] text-gray-400">
        <span>Markdown supported · Ctrl+B bold · Ctrl+I italic · Ctrl+K link</span>
        <span>{words} words · ~{Math.max(1, Math.ceil(words / 200))} min read</span>
      </div>
    </div>
  )
}

/* ── Editor (full-screen panel) ────────────────────────────────────────────── */
function PostEditor({ postId, categories, onClose, onSaved }) {
  const isEdit = postId != null
  const { data: existing, isLoading } = useQuery({
    queryKey: ['admin-blog-post', postId],
    queryFn: () => blogApi.getById(postId),
    enabled: isEdit,
  })

  const [form, setForm] = useState(EMPTY_POST)
  const [initial, setInitial] = useState(EMPTY_POST)
  const [slugTouched, setSlugTouched] = useState(false)
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(null) // 'draft' | 'publish' | 'save'

  useEffect(() => {
    if (!existing) return
    const loaded = { ...EMPTY_POST, ...existing }
    setForm(loaded); setInitial(loaded); setSlugTouched(true)
  }, [existing])

  const set = (field) => (val) => setForm((f) => ({ ...f, [field]: val }))
  const setTitle = (title) => setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : slugify(title) }))
  const dirty = JSON.stringify(form) !== JSON.stringify(initial)

  const requestClose = () => {
    if (dirty && !window.confirm('You have unsaved changes. Discard them?')) return
    onClose()
  }

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') requestClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const problems = []
  if (form.title.trim().length < 3) problems.push('Add a title (at least 3 characters).')
  if (form.excerpt.trim().length < 10) problems.push('Add a short summary (at least 10 characters).')

  const save = async (mode) => {
    setError(null)
    if (problems.length) { setError(problems.join(' ')); return }
    const payload = {
      ...form,
      is_published: mode === 'publish' ? true : mode === 'draft' ? false : form.is_published,
      slug: form.slug || null,
      cover_image_url: form.cover_image_url || null,
      cover_image_alt: form.cover_image_alt || null,
    }
    delete payload.id; delete payload.created_at; delete payload.updated_at; delete payload.read_time_minutes
    setSaving(mode)
    try {
      const saved = isEdit ? await blogApi.update(postId, payload) : await blogApi.create(payload)
      onSaved(saved, mode)
    } catch (err) {
      setError(extractError(err, 'Could not save the post'))
    } finally {
      setSaving(null)
    }
  }

  const dateValue = form.published_at ? form.published_at.slice(0, 10) : ''

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/50 flex items-stretch justify-center sm:p-4"
    >
      <motion.div
        initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
        transition={{ duration: 0.25 }}
        className="bg-gray-50 w-full max-w-6xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-white border-b border-gray-200">
          <div className="min-w-0">
            <h2 className="font-sans text-base font-bold text-gray-900 truncate">{isEdit ? 'Edit post' : 'New post'}</h2>
            <p className="font-sans text-xs text-gray-400">
              {isEdit && existing ? <>Last saved {new Date(existing.updated_at).toLocaleString()}</> : 'Draft — not visible on the site yet'}
              {dirty && <span className="text-amber-600 font-semibold"> · Unsaved changes</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isEdit && form.is_published ? (
              <button type="button" disabled={!!saving} onClick={() => save('save')}
                className="inline-flex items-center gap-1.5 bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white font-sans text-sm font-semibold px-4 py-2 rounded-lg transition">
                {saving === 'save' ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Update
              </button>
            ) : (
              <>
                <button type="button" disabled={!!saving} onClick={() => save('draft')}
                  className="hidden sm:inline-flex items-center gap-1.5 border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 text-gray-700 font-sans text-sm font-semibold px-4 py-2 rounded-lg transition">
                  {saving === 'draft' ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save draft
                </button>
                <button type="button" disabled={!!saving} onClick={() => save('publish')}
                  className="inline-flex items-center gap-1.5 bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white font-sans text-sm font-semibold px-4 py-2 rounded-lg transition">
                  {saving === 'publish' ? <Loader2 size={15} className="animate-spin" /> : <Eye size={15} />} Publish
                </button>
              </>
            )}
            <button type="button" onClick={requestClose} className="p-2 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition" title="Close (Esc)">
              <X size={18} />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-5 mt-4 flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2.5 font-sans text-sm">
            <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" /> {error}
          </div>
        )}

        {isEdit && isLoading ? (
          <div className="flex-1 flex items-center justify-center"><Loader2 size={28} className="animate-spin text-green-700" /></div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            <div className="grid lg:grid-cols-[1fr_320px] gap-5 p-5">
              {/* Main column */}
              <div className="space-y-5 min-w-0">
                <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
                  <div>
                    <Label>Title</Label>
                    <input value={form.title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Best Time to Climb Kilimanjaro"
                      className={`${inputCls} text-base font-semibold`} autoFocus={!isEdit} />
                  </div>
                  <div>
                    <Label hint="Used in the article's web address">URL slug</Label>
                    <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-green-600/30 focus-within:border-green-600">
                      <span className="pl-3 pr-1 font-sans text-xs text-gray-400 whitespace-nowrap">/blog/</span>
                      <input value={form.slug}
                        onChange={(e) => { setSlugTouched(true); set('slug')(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-')) }}
                        onBlur={() => set('slug')(slugify(form.slug))}
                        placeholder="auto-generated-from-title"
                        className="flex-1 py-2 pr-3 font-mono text-xs text-gray-700 focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <Label hint={`${form.excerpt.length}/600`}>Summary</Label>
                    <textarea value={form.excerpt} onChange={(e) => set('excerpt')(e.target.value.slice(0, 600))} rows={3}
                      placeholder="One or two sentences shown on the blog list and in Google / social previews."
                      className={`${inputCls} resize-none`} />
                  </div>
                </div>

                <div>
                  <Label>Article</Label>
                  <ContentEditor value={form.content} onChange={set('content')} />
                </div>
              </div>

              {/* Sidebar */}
              <div className="space-y-5">
                <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
                  <Toggle checked={form.is_published} onChange={set('is_published')}
                    label="Published" description={form.is_published ? 'Visible on the blog' : 'Saved as a draft'} />
                  <Toggle checked={form.is_featured} onChange={set('is_featured')}
                    label="Featured" description="Shown as the large post at the top. Only one post can be featured." />
                  <div>
                    <Label hint="Leave empty to use publish time">Publish date</Label>
                    <input type="date" value={dateValue}
                      onChange={(e) => set('published_at')(e.target.value ? new Date(`${e.target.value}T09:00:00Z`).toISOString() : null)}
                      className={inputCls} />
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
                  <div>
                    <Label>Category</Label>
                    <input list="blog-categories" value={form.category} onChange={(e) => set('category')(e.target.value)}
                      placeholder="Pick or type a new one" className={inputCls} />
                    <datalist id="blog-categories">
                      {categories.map((c) => <option key={c} value={c} />)}
                    </datalist>
                  </div>
                  <div>
                    <Label>Author</Label>
                    <input value={form.author_name} onChange={(e) => set('author_name')(e.target.value)} className={inputCls} />
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
                  <Label>Cover image</Label>
                  <CoverUploader url={form.cover_image_url} onChange={set('cover_image_url')} />
                  <div>
                    <Label hint="For accessibility & SEO">Image description</Label>
                    <input value={form.cover_image_alt || ''} onChange={(e) => set('cover_image_alt')(e.target.value)}
                      placeholder="e.g. Climbers near the summit at sunrise" className={inputCls} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}

/* ── Delete confirmation ───────────────────────────────────────────────────── */
function ConfirmDelete({ post, onCancel, onConfirm, busy }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4" onClick={onCancel}>
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
        onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <div className="w-11 h-11 rounded-full bg-red-50 flex items-center justify-center mb-4"><Trash2 size={20} className="text-red-600" /></div>
        <h3 className="font-sans text-base font-bold text-gray-900 mb-1">Delete this post?</h3>
        <p className="font-sans text-sm text-gray-500 mb-6">
          “{post.title}” will be permanently removed. If you only want to hide it, unpublish it instead.
        </p>
        <div className="flex gap-2">
          <button onClick={onCancel} className="flex-1 border border-gray-200 rounded-lg py-2 font-sans text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
          <button onClick={onConfirm} disabled={busy}
            className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg py-2 font-sans text-sm font-semibold text-white inline-flex items-center justify-center gap-1.5">
            {busy && <Loader2 size={14} className="animate-spin" />} Delete
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

/* ── Page ──────────────────────────────────────────────────────────────────── */
export default function AdminBlog() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [category, setCategory] = useState('all')
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new, number = edit id
  const [deleting, setDeleting] = useState(null)
  const [toast, setToast] = useState(null)

  const { data: posts = [], isLoading, isError } = useQuery({ queryKey: ['admin-blog'], queryFn: blogApi.listAll })

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-blog'] })
    qc.invalidateQueries({ queryKey: ['blog-posts'] })
    qc.invalidateQueries({ queryKey: ['blog-post'] })
  }
  const notify = (msg, tone = 'success') => {
    setToast({ msg, tone })
    setTimeout(() => setToast(null), 3000)
  }

  const quickUpdate = useMutation({
    mutationFn: ({ id, data }) => blogApi.update(id, data),
    onSuccess: (_, { data }) => {
      refresh()
      if ('is_published' in data) notify(data.is_published ? 'Post published' : 'Post moved to drafts')
      if ('is_featured' in data) notify(data.is_featured ? 'Post is now featured' : 'Post is no longer featured')
    },
    onError: (err) => notify(extractError(err, 'Update failed'), 'error'),
  })
  const remove = useMutation({
    mutationFn: (id) => blogApi.remove(id),
    onSuccess: () => { refresh(); setDeleting(null); notify('Post deleted') },
    onError: (err) => notify(extractError(err, 'Delete failed'), 'error'),
  })

  const categories = useMemo(
    () => Array.from(new Set([...DEFAULT_CATEGORIES, ...posts.map((p) => p.category)])).sort(),
    [posts],
  )
  const counts = {
    all: posts.length,
    published: posts.filter((p) => p.is_published).length,
    draft: posts.filter((p) => !p.is_published).length,
  }
  const featured = posts.find((p) => p.is_featured)

  const q = search.trim().toLowerCase()
  const visible = posts.filter((p) =>
    (status === 'all' || (status === 'published') === p.is_published) &&
    (category === 'all' || p.category === category) &&
    (!q || p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q)),
  )

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-sans text-xl font-bold text-gray-900">Blog</h1>
          <p className="font-sans text-sm text-gray-500">Write, publish and organise the articles on your blog page.</p>
        </div>
        <button onClick={() => setEditing(null)}
          className="inline-flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 text-white font-sans text-sm font-semibold px-4 py-2.5 rounded-lg shadow-sm transition">
          <Plus size={16} /> New post
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Total posts', value: counts.all, cls: 'text-gray-900' },
          { label: 'Published', value: counts.published, cls: 'text-green-700' },
          { label: 'Drafts', value: counts.draft, cls: 'text-gray-500' },
          { label: 'Featured', value: featured ? featured.title : 'None', cls: 'text-amber-600 text-sm truncate', small: true },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl px-4 py-3 min-w-0">
            <p className="font-sans text-[11px] font-semibold uppercase tracking-wide text-gray-400">{s.label}</p>
            <p className={`font-sans font-bold mt-0.5 ${s.small ? '' : 'text-2xl'} ${s.cls}`} title={s.small ? String(s.value) : undefined}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-gray-200 rounded-xl p-3 flex flex-col lg:flex-row gap-3 lg:items-center">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search posts…" className={`${inputCls} pl-9`} />
        </div>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {[['all', 'All'], ['published', 'Published'], ['draft', 'Drafts']].map(([k, label]) => (
            <button key={k} onClick={() => setStatus(k)}
              className={`font-sans text-xs font-semibold px-3 py-1.5 rounded-md transition ${status === k ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}>
              {label} <span className="text-gray-400">{counts[k]}</span>
            </button>
          ))}
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputCls} lg:w-48`}>
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* List */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="py-16 flex justify-center"><Loader2 size={26} className="animate-spin text-green-700" /></div>
        ) : isError ? (
          <p className="py-16 text-center font-sans text-sm text-red-500">Couldn’t load posts. Check that your role has the “Manage Blog” permission.</p>
        ) : visible.length === 0 ? (
          <div className="py-16 text-center">
            <FileText size={34} className="mx-auto text-gray-300 mb-3" />
            <p className="font-sans text-sm text-gray-500 mb-4">{posts.length ? 'No posts match your filters.' : 'No blog posts yet.'}</p>
            {!posts.length && (
              <button onClick={() => setEditing(null)} className="inline-flex items-center gap-2 text-green-700 font-sans text-sm font-semibold hover:underline">
                <Plus size={15} /> Write your first post
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {visible.map((p) => (
              <li key={p.id} className="flex items-center gap-4 px-4 py-3 hover:bg-gray-50/70 transition-colors">
                <button onClick={() => setEditing(p.id)} className="flex-shrink-0">
                  <Thumb url={p.cover_image_url} className="w-20 h-14 sm:w-24 sm:h-16 rounded-lg" />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <StatusBadge post={p} />
                    {p.is_featured && (
                      <span className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                        <Star size={10} className="fill-amber-500 text-amber-500" /> Featured
                      </span>
                    )}
                    <span className={`font-sans text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${categoryColor(p.category)}`}>{p.category}</span>
                  </div>
                  <button onClick={() => setEditing(p.id)} className="block text-left font-sans text-sm font-semibold text-gray-900 hover:text-green-700 truncate max-w-full">
                    {p.title}
                  </button>
                  <p className="font-sans text-xs text-gray-400 truncate">
                    {p.is_published ? formatPostDate(p.published_at, { day: 'numeric', month: 'short', year: 'numeric' }) : `Edited ${formatPostDate(p.updated_at, { day: 'numeric', month: 'short', year: 'numeric' })}`}
                    {' · '}{p.read_time_minutes} min read · {p.author_name}
                  </p>
                </div>
                <div className="flex items-center gap-0.5 flex-shrink-0">
                  <button title={p.is_featured ? 'Remove from featured' : 'Make featured'}
                    onClick={() => quickUpdate.mutate({ id: p.id, data: { is_featured: !p.is_featured } })}
                    className={`p-2 rounded-lg transition ${p.is_featured ? 'text-amber-500 hover:bg-amber-50' : 'text-gray-300 hover:text-amber-500 hover:bg-amber-50'}`}>
                    <Star size={16} className={p.is_featured ? 'fill-amber-400' : ''} />
                  </button>
                  <button title={p.is_published ? 'Unpublish (move to drafts)' : 'Publish'}
                    onClick={() => quickUpdate.mutate({ id: p.id, data: { is_published: !p.is_published } })}
                    className="p-2 rounded-lg text-gray-400 hover:text-green-700 hover:bg-green-50 transition">
                    {p.is_published ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  {p.is_published && (
                    <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer" title="View on site"
                      className="hidden sm:block p-2 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition">
                      <ExternalLink size={16} />
                    </a>
                  )}
                  <button title="Edit" onClick={() => setEditing(p.id)} className="p-2 rounded-lg text-gray-400 hover:text-gray-800 hover:bg-gray-100 transition">
                    <Pencil size={16} />
                  </button>
                  <button title="Delete" onClick={() => setDeleting(p)} className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition">
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AnimatePresence>
        {editing !== undefined && (
          <PostEditor
            key={editing ?? 'new'}
            postId={editing}
            categories={categories}
            onClose={() => setEditing(undefined)}
            onSaved={(saved, mode) => {
              refresh()
              qc.invalidateQueries({ queryKey: ['admin-blog-post', saved.id] })
              setEditing(undefined)
              notify(mode === 'publish' ? 'Post published' : mode === 'draft' ? 'Draft saved' : 'Post updated')
            }}
          />
        )}
        {deleting && (
          <ConfirmDelete post={deleting} busy={remove.isPending}
            onCancel={() => setDeleting(null)} onConfirm={() => remove.mutate(deleting.id)} />
        )}
        {toast && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className={`fixed bottom-6 right-6 z-[70] font-sans text-sm font-semibold px-4 py-3 rounded-xl shadow-lg ${toast.tone === 'error' ? 'bg-red-600 text-white' : 'bg-gray-900 text-white'}`}>
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
