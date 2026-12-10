import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check, Copy, Download, Heart, Image as ImageIcon, MessageCircle, Moon, Share2, Sun, X } from 'lucide-react'
import type { Article } from './types'
import { shortDate } from './lib/utils'

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return <Link className={`esther-brand${compact ? ' esther-brand--compact' : ''}`} to="/">
    <span className="esther-brand__mark" aria-hidden="true">=</span>
    <span className="esther-brand__word">Esther</span>
  </Link>
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => localStorage.getItem('esther-theme') === 'light' ? 'light' : 'dark')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#241f22' : '#fcfaf4')
    localStorage.setItem('esther-theme', theme)
  }, [theme])
  const dark = theme === 'dark'
  return <button className="icon-button theme-button" type="button" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}>
    {dark ? <Sun size={21} /> : <Moon size={21} />}
  </button>
}

export function InstallAppButton() {
  const [prompt, setPrompt] = useState<any>()
  const [ios, setIos] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    const onPrompt = (event: Event) => { event.preventDefault(); setPrompt(event) }
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone
    setIos(/iPad|iPhone|iPod/.test(navigator.userAgent) && !standalone)
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])
  if (!prompt && !ios) return null
  const install = async () => {
    if (ios) { setMessage('In Safari, tap Share and choose Add to Home Screen.'); return }
    prompt.prompt()
    const result = await prompt.userChoice
    if (result.outcome === 'accepted') setPrompt(undefined)
  }
  return <>
    <button className="install-button" type="button" onClick={install}><Download size={17} /> Install Esther</button>
    {message && <p className="install-message" role="status">{message}</p>}
  </>
}

export function Header() {
  const navigate = useNavigate()
  return <header className="reader-header">
    <BrandMark compact />
    <div className="reader-header__actions">
      <ThemeToggle />
      <button className="icon-button" onClick={() => navigate('/studio')} aria-label="Open your writing desk"><span aria-hidden="true">✦</span></button>
    </div>
  </header>
}

export function Footer() {
  return <footer className="reader-footer">
    <BrandMark compact />
    <span>Made for unhurried stories.</span>
  </footer>
}

export function ArticleTile({ article, featured = false }: { article: Article; featured?: boolean }) {
  return <article className={`story-card${featured ? ' story-card--featured' : ''}`}>
    {article.coverImage?.url && <Link to={`/blog/${article.slug}`} className="story-card__image"><img src={article.coverImage.url} alt={article.coverImage.alt || article.title} /></Link>}
    <div className="story-card__body">
      <div className="story-card__meta"><span className={article.status === 'published' ? 'status status--published' : 'status'}>{article.status === 'published' ? 'Published' : 'Draft'}</span>{article.publishedAt && <span>{shortDate(article.publishedAt)}</span>}</div>
      <Link to={`/blog/${article.slug}`}><h2>{article.title}</h2></Link>
      {featured && article.excerpt && <p>{article.excerpt}</p>}
      <span className="story-card__stats"><Heart size={15} /> {article.likesCount} <MessageCircle size={15} /> {article.commentsCount}</span>
    </div>
  </article>
}

export function ShareBar({ article, label = 'Share post' }: { article: Article; label?: string }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const url = `${window.location.origin}/blog/${article.slug}`
  const copy = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: article.title, text: article.excerpt, url }); return } catch { /* fall back to copying */ }
    }
    await copy()
  }
  return <>
    <button className="icon-button" type="button" aria-label={label} onClick={() => setOpen(true)}><Share2 size={21} /></button>
    {open && <div className="sheet-backdrop" role="presentation" onClick={() => setOpen(false)}>
      <section className="action-sheet" role="dialog" aria-modal="true" aria-label="Share post" onClick={event => event.stopPropagation()}>
        <div className="action-sheet__heading"><h2>Share post</h2><button className="icon-button" onClick={() => setOpen(false)} aria-label="Close"><X /></button></div>
        <p>Anyone with the link can read this post.</p>
        <div className="share-preview">
          {article.coverImage?.url ? <img src={article.coverImage.url} alt="" /> : <span><ImageIcon size={20} /></span>}
          <div><strong>{article.title}</strong><small>By {article.author?.name || 'Esther'} · {article.readingTime} min read</small></div>
        </div>
        <div className="share-url">⌁ <span>{url}</span></div>
        <div className="sheet-actions">
          <button className="button button--primary" onClick={copy}>{copied ? <Check size={19} /> : <Copy size={19} />}{copied ? 'Copied' : 'Copy link'}</button>
          <button className="button button--secondary" onClick={share}><Share2 size={19} /> Share…</button>
        </div>
      </section>
    </div>}
  </>
}
