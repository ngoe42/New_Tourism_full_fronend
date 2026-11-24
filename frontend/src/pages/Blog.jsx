import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, ArrowRight, Rss, ImageOff } from 'lucide-react'
import { blogApi } from '../api/blog'
import { resolveImageUrl } from '../utils/imageUrl'
import { categoryColor, formatPostDate } from '../utils/blog'

function Cover({ post, className = '' }) {
  const [failed, setFailed] = useState(false)
  if (!post.cover_image_url || failed) {
    return (
      <div className={`w-full h-full bg-gradient-to-br from-green-900 to-green-700 flex items-center justify-center ${className}`}>
        <ImageOff size={28} className="text-white/30" />
      </div>
    )
  }
  return (
    <img
      src={resolveImageUrl(post.cover_image_url)}
      alt={post.cover_image_alt || post.title}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ${className}`}
    />
  )
}

function CardSkeleton({ big = false }) {
  return (
    <div className={`bg-white rounded-3xl overflow-hidden border border-gray-100 animate-pulse ${big ? 'grid md:grid-cols-2 mb-12' : ''}`}>
      <div className={big ? 'h-64 md:h-80 bg-gray-200' : 'h-48 bg-gray-200'} />
      <div className="p-6 space-y-3">
        <div className="h-3 w-24 bg-gray-200 rounded-full" />
        <div className="h-5 w-3/4 bg-gray-200 rounded" />
        <div className="h-3 w-full bg-gray-100 rounded" />
        <div className="h-3 w-2/3 bg-gray-100 rounded" />
      </div>
    </div>
  )
}

export default function Blog() {
  const [activeCategory, setActiveCategory] = useState('All')
  const { data: posts = [], isLoading, isError } = useQuery({
    queryKey: ['blog-posts'],
    queryFn: blogApi.list,
  })

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(posts.map((p) => p.category)))],
    [posts],
  )
  const filtered = activeCategory === 'All' ? posts : posts.filter((p) => p.category === activeCategory)
  // The admin-chosen featured post leads; otherwise the newest one does.
  const featured = filtered.find((p) => p.is_featured) ?? filtered[0]
  const rest = filtered.filter((p) => p !== featured)

  return (
    <div className="bg-[#faf8f3] min-h-screen">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative bg-green-950 pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_#2a7a5c_0%,_#1a5c43_60%)]" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="font-sans text-[11px] font-semibold text-[#c9a96e] uppercase tracking-[0.25em] mb-3"
          >
            Stories &amp; Guides
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-5"
          >
            The Nelson Safari Blog
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="font-sans text-base text-white/70 max-w-2xl mx-auto leading-relaxed"
          >
            Travel guides, wildlife insights, destination spotlights, and stories from the field — everything you need to plan your perfect Tanzania adventure.
          </motion.p>
        </div>
      </section>

      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">

          {/* Category filter */}
          {categories.length > 2 && (
            <div className="flex flex-wrap justify-center gap-2 mb-10">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setActiveCategory(c)}
                  className={`font-sans text-xs font-semibold px-4 py-2 rounded-full border transition-colors ${
                    activeCategory === c
                      ? 'bg-green-900 text-white border-green-900'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-green-700 hover:text-green-800'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          {isLoading && (
            <>
              <CardSkeleton big />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {[0, 1, 2].map((i) => <CardSkeleton key={i} />)}
              </div>
            </>
          )}

          {!isLoading && (isError || !featured) && (
            <div className="text-center py-16">
              <BookOpen size={36} className="text-gray-300 mx-auto mb-3" />
              <p className="font-sans text-gray-500">
                {isError ? 'We couldn\u2019t load the articles right now. Please try again shortly.' : 'No articles published yet. Check back soon!'}
              </p>
            </div>
          )}

          {/* Featured post */}
          {!isLoading && featured && (
          <motion.div
            key={featured.id}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
          <Link
            to={`/blog/${featured.slug}`}
            className="group relative bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-500 border border-gray-100 mb-12 grid md:grid-cols-2"
          >
            <div className="relative h-64 md:h-auto md:min-h-[320px] overflow-hidden">
              <Cover post={featured} />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/10" />
            </div>
            <div className="p-8 lg:p-10 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-4">
                <span className={`font-sans text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${categoryColor(featured.category)}`}>
                  {featured.category}
                </span>
                <span className="font-sans text-xs text-gray-400">
                  {formatPostDate(featured.published_at)} · {featured.read_time_minutes} min read
                </span>
              </div>
              <h2 className="font-serif text-2xl lg:text-3xl font-bold text-green-950 mb-4 group-hover:text-green-700 transition-colors leading-tight">
                {featured.title}
              </h2>
              <p className="font-sans text-sm text-gray-500 leading-relaxed mb-6 line-clamp-3">
                {featured.excerpt}
              </p>
              <span className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-green-800 group-hover:text-green-600 transition-colors">
                Read Article <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </span>
            </div>
          </Link>
          </motion.div>
          )}

          {/* Post grid */}
          {!isLoading && rest.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {rest.map((post, idx) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
              >
              <Link
                to={`/blog/${post.slug}`}
                className="group flex flex-col h-full bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow duration-500 border border-gray-100"
              >
                <div className="relative h-48 overflow-hidden">
                  <Cover post={post} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <span className={`font-sans text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${categoryColor(post.category)}`}>
                      {post.category}
                    </span>
                    <span className="font-sans text-[11px] text-gray-400">{post.read_time_minutes} min read</span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-green-950 mb-2 group-hover:text-green-700 transition-colors leading-snug">
                    {post.title}
                  </h3>
                  <p className="font-sans text-sm text-gray-500 leading-relaxed line-clamp-2 mb-4">
                    {post.excerpt}
                  </p>
                  <div className="flex items-center justify-between mt-auto">
                    <span className="font-sans text-xs text-gray-400">{formatPostDate(post.published_at)}</span>
                    <span className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-green-800 group-hover:text-green-600 transition-colors">
                      Read <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </Link>
              </motion.div>
            ))}
          </div>
          )}

          {/* Coming soon notice */}
          <div className="mt-14 text-center">
            <div className="inline-flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-6 py-4">
              <Rss size={16} className="text-amber-600 flex-shrink-0" />
              <p className="font-sans text-sm text-amber-800">
                <strong>More articles coming soon.</strong> Subscribe to stay updated on new guides and stories.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* ── Newsletter CTA ────────────────────────────────────────────────── */}
      <section className="bg-green-950 py-16">
        <div className="max-w-2xl mx-auto px-6 text-center">
          <BookOpen size={32} className="text-[#c9a96e] mx-auto mb-4" />
          <h2 className="font-serif text-3xl font-bold text-white mb-3">
            Never Miss a Story
          </h2>
          <p className="font-sans text-white/60 mb-8 text-sm leading-relaxed">
            Get travel tips, wildlife guides, and exclusive offers straight to your inbox.
          </p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 bg-[#c9a96e] text-white font-sans font-semibold text-sm px-8 py-3 rounded-full hover:bg-[#b8935a] transition-colors shadow-lg"
          >
            Get in Touch <ArrowRight size={15} />
          </Link>
        </div>
      </section>

    </div>
  )
}
