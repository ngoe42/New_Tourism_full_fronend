/**
 * Tiny, safe Markdown renderer for blog articles — builds React elements,
 * never injects HTML. Supports: ## / ### headings, paragraphs, - or * lists,
 * 1. numbered lists, > quotes, **bold**, *italic*, [links](https://…).
 */
import { Fragment } from 'react'

const INLINE_RE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g

function safeHref(href) {
  return /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(href) ? href : null
}

function renderInline(text, keyPrefix) {
  return text.split(INLINE_RE).filter(Boolean).map((part, i) => {
    const key = `${keyPrefix}-${i}`
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key} className="font-semibold text-green-950">{part.slice(2, -2)}</strong>
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
    if (link) {
      const href = safeHref(link[2])
      if (!href) return <Fragment key={key}>{link[1]}</Fragment>
      const external = /^https?:\/\//i.test(href)
      return (
        <a key={key} href={href}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          className="text-green-700 underline underline-offset-2 hover:text-green-900">
          {link[1]}
        </a>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>
    }
    return <Fragment key={key}>{part}</Fragment>
  })
}

export default function Markdown({ source = '', className = '' }) {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()
    const k = `b${blocks.length}`

    if (!trimmed) { i++; continue }

    if (trimmed.startsWith('### ')) {
      blocks.push(<h3 key={k} className="font-serif text-xl font-bold text-green-950 mt-8 mb-3">{renderInline(trimmed.slice(4), k)}</h3>)
      i++; continue
    }
    if (trimmed.startsWith('## ')) {
      blocks.push(<h2 key={k} className="font-serif text-2xl font-bold text-green-950 mt-10 mb-4">{renderInline(trimmed.slice(3), k)}</h2>)
      i++; continue
    }
    if (/^[-*] /.test(trimmed)) {
      const items = []
      while (i < lines.length && /^[-*] /.test(lines[i].trim())) { items.push(lines[i].trim().slice(2)); i++ }
      blocks.push(
        <ul key={k} className="list-disc pl-6 space-y-2 my-5 marker:text-gold">
          {items.map((it, j) => <li key={j}>{renderInline(it, `${k}-${j}`)}</li>)}
        </ul>
      )
      continue
    }
    if (/^\d+\. /.test(trimmed)) {
      const items = []
      while (i < lines.length && /^\d+\. /.test(lines[i].trim())) { items.push(lines[i].trim().replace(/^\d+\. /, '')); i++ }
      blocks.push(
        <ol key={k} className="list-decimal pl-6 space-y-2 my-5 marker:text-green-700 marker:font-semibold">
          {items.map((it, j) => <li key={j}>{renderInline(it, `${k}-${j}`)}</li>)}
        </ol>
      )
      continue
    }
    if (trimmed.startsWith('> ')) {
      const quote = []
      while (i < lines.length && lines[i].trim().startsWith('> ')) { quote.push(lines[i].trim().slice(2)); i++ }
      blocks.push(
        <blockquote key={k} className="border-l-4 border-gold bg-amber-50/50 px-5 py-3 my-6 italic text-gray-700 rounded-r-lg">
          {renderInline(quote.join(' '), k)}
        </blockquote>
      )
      continue
    }

    const para = []
    while (i < lines.length && lines[i].trim() && !/^(#{2,3} |[-*] |\d+\. |> )/.test(lines[i].trim())) {
      para.push(lines[i].trim()); i++
    }
    blocks.push(<p key={k} className="my-5">{renderInline(para.join(' '), k)}</p>)
  }

  return <div className={`font-sans text-[15px] sm:text-base text-gray-600 leading-relaxed ${className}`}>{blocks}</div>
}
