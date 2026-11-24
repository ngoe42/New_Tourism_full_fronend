import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { Helmet } from 'react-helmet-async'
import { ArrowLeft, ArrowRight, Calendar, Clock, User, Link2, Check, MessageCircle, BookOpen } from 'lucide-react'
import SEO from '../components/SEO'
import Markdown from '../components/Markdown'
import { blogApi } from '../api/blog'
import { resolveImageUrl } from '../utils/imageUrl'
import { categoryColor, formatPostDate } from '../utils/blog'

function ShareBar({ title }) {
  const [copied, setCopied] = useState(false)
  const url = typeof window !== 'undefined' ? window.location.href.split('?')[0] : ''

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard blocked — ignore */ }
  }

  const btn = 'inline-flex items-center gap-2 font-sans text-xs font-semibold px-4 py-2 rounded-full border transition-colors'
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-sans text-xs font-semibold text-gray-400 uppercase tracking-wider mr-1">Share</span>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`}
        target="_blank" rel="noopener noreferrer"
        className={`${btn} border-green-200 text-green-700 hover:bg-green-50`}
      >
        <MessageCircle size={13} /> WhatsApp
      </a>
      <button onClick={copy} className={`${btn} border-gray-200 text-gray-600 hover:bg-gray-50`}>
        {copied ? <><Check size={13} className="text-green-600" /> Copied</> : <><Link2 size={13} /> Copy link</>}
      </button>
    </div>
  )
}

function ArticleSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-[340px] sm:h-[440px] bg-gray-300" />
      <div className="max-w-3xl mx-auto px-6 py-12 space-y-4">
        {[100, 92, 96, 70, 100, 85].map((w, i) => (
          <div key={i} className="h-4 bg-gray-200 rounded" style={{ width: `${w}%` }} />
        ))}
      </div>
    </div>
  )
}

export default function BlogPost() {
  const { slug } = useParams()

  const { data: post, isLoading, isError } = useQuery({
    queryKey: ['blog-post', slug],
    queryFn: () => blogApi.getBySlug(slug),
    retry: (count, err) => err?.response?.status !== 404 && count < 2,
  })
  const { data: allPosts = [] } = useQuery({ queryKey: ['blog-posts'], queryFn: blogApi.list })

  if (isLoading) return <div className="bg-[#faf8f3] min-h-screen"><ArticleSkeleton /></div>

  if (isError || !post) {
    return (
      <div className="bg-[#faf8f3] min-h-screen flex items-center justify-center px-6 pt-24">
        <SEO title="Article Not Found — Nelson Tour and Safari" noindex />
        <div className="text-center">
          <BookOpen size={40} className="text-gray-300 mx-auto mb-4" />
          <h1 className="font-serif text-3xl font-bold text-green-950 mb-2">Article not found</h1>
          <p className="font-sans text-gray-500 mb-6">This article may have been moved or unpublished.</p>
          <Link to="/blog" className="inline-flex items-center gap-2 bg-green-800 text-white font-sans text-sm font-semibold px-6 py-3 rounded-full hover:bg-green-900 transition-colors">
            <ArrowLeft size={15} /> Back to the blog
          </Link>
        </div>
      </div>
    )
  }

  const cover = resolveImageUrl(post.cover_image_url)
  const others = allPosts.filter((p) => p.id !== post.id)
  const related = [
    ...others.filter((p) => p.category === post.category),
    ...others.filter((p) => p.category !== post.category),
  ].slice(0, 3)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: cover || undefined,
    datePublished: post.published_at,
    dateModified: post.updated_at,
    author: { '@type': 'Organization', name: post.author_name },
    publisher: { '@type': 'Organization', name: 'Nelson Tours & Safaris' },
  }

  return (
    <div className="bg-[#faf8f3] min-h-screen">
      <SEO
        title={`${post.title} — Nelson Tour and Safari Blog`}
        description={post.excerpt}
        canonicalPath={`/blog/${post.slug}`}
        image={cover || undefined}
      />
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      {/* ── Cover hero ───────────────────────────────────────────────────── */}
      <header className="relative h-[380px] sm:h-[480px] overflow-hidden bg-green-950">
        {cover && (
          <img src={cover} alt={post.cover_image_alt || post.title} className="absolute inset-0 w-full h-full object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-green-950 via-green-950/60 to-green-950/20" />
        <div className="relative z-10 h-full max-w-3xl mx-auto px-6 flex flex-col justify-end pb-10 sm:pb-14">
          <Link to="/blog" className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-white/70 hover:text-white mb-5 transition-colors w-fit">
            <ArrowLeft size={14} /> All articles
          </Link>
          <motion.span
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className={`font-sans text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full w-fit mb-4 ${categoryColor(post.category)}`}
          >
            {post.category}
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight mb-5"
          >
            {post.title}
          </motion.h1>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-sans text-xs text-white/70">
            <span className="inline-flex items-center gap-1.5"><User size={13} className="text-gold" /> {post.author_name}</span>
            <span className="inline-flex items-center gap-1.5"><Calendar size={13} className="text-gold" /> {formatPostDate(post.published_at, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <span className="inline-flex items-center gap-1.5"><Clock size={13} className="text-gold" /> {post.read_time_minutes} min read</span>
          </div>
        </div>
      </header>

      {/* ── Article ──────────────────────────────────────────────────────── */}
      <article className="max-w-3xl mx-auto px-6 py-12 sm:py-16">
        <p className="font-serif text-lg sm:text-xl text-green-950/80 leading-relaxed border-l-4 border-gold pl-5 mb-8">
          {post.excerpt}
        </p>
        <Markdown source={post.content} />

        <div className="mt-12 pt-6 border-t border-gray-200">
          <ShareBar title={post.title} />
        </div>

        {/* CTA */}
        <div className="mt-12 rounded-3xl bg-green-950 p-8 sm:p-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_#2a7a5c_0%,_transparent_60%)]" />
          <div className="relative">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white mb-3">Ready to plan your adventure?</h2>
            <p className="font-sans text-sm text-white/60 mb-6 max-w-md mx-auto">
              Our local experts will build a trip around your dates, budget, and dreams.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/tours" className="inline-flex items-center justify-center gap-2 bg-gold text-white font-sans font-semibold text-sm px-6 py-3 rounded-full hover:bg-[#b8935a] transition-colors">
                Explore Tours <ArrowRight size={15} />
              </Link>
              <Link to="/contact" className="inline-flex items-center justify-center gap-2 border border-white/30 text-white font-sans font-semibold text-sm px-6 py-3 rounded-full hover:bg-white/10 transition-colors">
                Talk to an Expert
              </Link>
            </div>
          </div>
        </div>
      </article>

      {/* ── Related ──────────────────────────────────────────────────────── */}
      {related.length > 0 && (
        <section className="border-t border-gray-200 bg-white/50 py-14">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <h2 className="font-serif text-2xl font-bold text-green-950 mb-8">Keep reading</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {related.map((p) => (
                <Link key={p.id} to={`/blog/${p.slug}`} className="group bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-shadow duration-500">
                  <div className="h-44 overflow-hidden bg-green-900">
                    {p.cover_image_url && (
                      <img src={resolveImageUrl(p.cover_image_url)} alt={p.cover_image_alt || p.title} loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    )}
                  </div>
                  <div className="p-6">
                    <span className={`font-sans text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${categoryColor(p.category)}`}>
                      {p.category}
                    </span>
                    <h3 className="font-serif text-lg font-bold text-green-950 mt-3 group-hover:text-green-700 transition-colors leading-snug">
                      {p.title}
                    </h3>
                    <p className="font-sans text-xs text-gray-400 mt-2">{p.read_time_minutes} min read</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
