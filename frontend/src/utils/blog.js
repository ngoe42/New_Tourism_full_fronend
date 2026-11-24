export const DEFAULT_CATEGORIES = [
  'Kilimanjaro', 'Wildlife', 'Beach & Island', 'Travel Tips', 'Destinations', 'Experiences',
]

const CATEGORY_COLORS = {
  'Kilimanjaro':    'bg-blue-50 text-blue-700',
  'Wildlife':       'bg-amber-50 text-amber-700',
  'Beach & Island': 'bg-cyan-50 text-cyan-700',
  'Travel Tips':    'bg-purple-50 text-purple-700',
  'Destinations':   'bg-green-50 text-green-700',
  'Experiences':    'bg-orange-50 text-orange-700',
}
const FALLBACK_COLORS = [
  'bg-rose-50 text-rose-700', 'bg-indigo-50 text-indigo-700',
  'bg-teal-50 text-teal-700', 'bg-lime-50 text-lime-700',
]

/** Stable colour for any category, including ones admins create later. */
export function categoryColor(category = '') {
  if (CATEGORY_COLORS[category]) return CATEGORY_COLORS[category]
  let h = 0
  for (const ch of category) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return FALLBACK_COLORS[h % FALLBACK_COLORS.length]
}

export function formatPostDate(iso, opts = { month: 'long', year: 'numeric' }) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-GB', opts)
}
