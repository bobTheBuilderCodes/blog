import { FormEvent, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Heart, LoaderCircle, MessageCircle, Send, Share2 } from 'lucide-react'
import { ArticleTile, ShareBar } from './components'
import { api } from './lib/api'
import { visitor } from './lib/utils'
import type { Article, Comment, PageResult } from './types'

function useData<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    setData(undefined); setError('')
    load().then(result => active && setData(result)).catch(reason => active && setError(reason instanceof Error ? reason.message : 'Something went wrong.'))
    return () => { active = false }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return { data, error }
}

const Loader = () => <main className="reader-page reader-loader"><LoaderCircle className="spin" /><span>Loading your reading room…</span></main>
const ErrorState = ({ message }: { message: string }) => <main className="reader-page empty-page"><p className="kicker">A quiet interruption</p><h1>We couldn’t find that story.</h1><p>{message}</p><Link className="text-link" to="/">Return home</Link></main>
const readableDate = (value?: string) => value ? new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(value)) : 'Just now'

export function Home() {
  const { data, error } = useData(() => api.articles('?limit=24'), [])
  if (error) return <ErrorState message={error} />
  if (!data) return <Loader />
  const stories = data.data
  return <main className="reader-page reader-home">
    <section className="reader-home__intro"><p className="kicker">Field notes from Esther</p><h1>Stories with room to breathe.</h1><p>Small observations, longer essays, and the things worth carrying with you.</p></section>
    {stories.length ? <section className="reader-grid"><ArticleTile article={stories[0]} featured />{stories.slice(1).map(article => <ArticleTile article={article} key={article._id} />)}</section> : <section className="empty-page"><h2>There are no published stories yet.</h2><p>The next one is already taking shape.</p></section>}
  </main>
}

export function ArticlePage() {
  const { slug = '' } = useParams()
  const { data: article, error } = useData(() => api.article(slug), [slug])
  const [comments, setComments] = useState<Comment[]>([])
  const [liked, setLiked] = useState(false)
  const [likes, setLikes] = useState(0)
  const [discussion, setDiscussion] = useState(false)
  const [comment, setComment] = useState('')
  const [notice, setNotice] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!article) return
    setLikes(article.likesCount)
    setLiked(false)
    api.comments(article._id).then(setComments).catch(() => setComments([]))
  }, [article?._id])

  if (error) return <ErrorState message={error} />
  if (!article) return <Loader />
  const toggleLike = async () => {
    try {
      const result = liked ? await api.unlike(article._id, visitor()) : await api.like(article._id, visitor())
      setLikes(result.likesCount); setLiked(!liked)
    } catch (reason) { setNotice(reason instanceof Error ? reason.message : 'Could not save your like.') }
  }
  const postComment = async (event: FormEvent) => {
    event.preventDefault()
    if (!comment.trim()) return
    setSending(true)
    try {
      const newComment = await api.postComment(article._id, { name: 'Reader', content: comment.trim() })
      setComments(current => [newComment, ...current]); setComment(''); setNotice('Your comment is now live.')
    } catch (reason) { setNotice(reason instanceof Error ? reason.message : 'Could not post your comment.') }
    finally { setSending(false) }
  }

  return <main className="reader-page reader-story">
    <Link className="reader-back" to="/"><ArrowLeft size={20} /> All stories</Link>
    <article>
      <p className="kicker">{article.category || 'Field notes'} / Essay</p>
      <h1>{article.title}</h1>
      {article.excerpt && <p className="reader-story__excerpt">{article.excerpt}</p>}
      <div className="reader-author"><span className="avatar">{(article.author?.name || 'E').slice(0, 1)}</span><span><strong>{article.author?.name || 'Esther'}</strong><small>{readableDate(article.publishedAt || article.createdAt)} · {article.readingTime} min read</small></span><ShareBar article={article} /></div>
      {article.coverImage?.url && <figure className="reader-cover"><img src={article.coverImage.url} alt={article.coverImage.alt || article.title} /></figure>}
      <div className="article-copy" dangerouslySetInnerHTML={{ __html: article.content }} />
    </article>
    <section className="reader-reactions">
      <button className={`reaction-button${liked ? ' reaction-button--active' : ''}`} onClick={toggleLike}><Heart size={20} fill={liked ? 'currentColor' : 'none'} /> {likes} likes</button>
      <button className="reaction-button" onClick={() => setDiscussion(true)}><MessageCircle size={20} /> {comments.length} comments</button>
    </section>
    {discussion && <section className="discussion" aria-label="Discussion">
      <div className="discussion__heading"><button className="icon-button" onClick={() => setDiscussion(false)} aria-label="Back"><ArrowLeft /></button><h2>Discussion</h2><ShareBar article={article} /></div>
      <p className="kicker">In response to</p><h3>{article.title}</h3>
      <div className="comments-list">{comments.length ? comments.map(item => <article className="comment" key={item._id}><span className="avatar avatar--small">{item.name.slice(0, 1)}</span><div><strong>{item.name}</strong><small>{readableDate(item.createdAt)}</small><p>{item.content}</p></div></article>) : <p className="muted">Start the conversation.</p>}</div>
      <form className="comment-form" onSubmit={postComment}><input value={comment} onChange={event => setComment(event.target.value)} placeholder="Write a comment…" maxLength={1500} aria-label="Write a comment" /><button className="button button--primary" disabled={sending}>{sending ? 'Posting…' : 'Post'} <Send size={16} /></button></form>
      {notice && <p className="toast" role="status">{notice}</p>}
    </section>}
    {!discussion && notice && <p className="toast" role="status">{notice}</p>}
  </main>
}

export function Archive() {
  const { data, error } = useData(() => api.articles('?limit=100'), [])
  if (error) return <ErrorState message={error} />
  if (!data) return <Loader />
  return <main className="reader-page archive-page"><p className="kicker">The collection</p><h1>All stories</h1><section className="reader-grid">{data.data.map(article => <ArticleTile article={article} key={article._id} />)}</section></main>
}

export function CategoryPage() {
  const { category = '' } = useParams()
  const { data, error } = useData(() => api.articles(`?category=${encodeURIComponent(category)}&limit=100`), [category])
  if (error) return <ErrorState message={error} />
  if (!data) return <Loader />
  return <main className="reader-page archive-page"><p className="kicker">Topic</p><h1>{category || 'Stories'}</h1><section className="reader-grid">{data.data.map(article => <ArticleTile article={article} key={article._id} />)}</section></main>
}

export function SearchPage() {
  const [params] = useSearchParams()
  const query = params.get('q') || ''
  const { data, error } = useData<PageResult<Article>>(() => query ? api.search(query) : Promise.resolve({ data: [], page: 1, total: 0, pages: 0 }), [query])
  if (error) return <ErrorState message={error} />
  if (!data) return <Loader />
  return <main className="reader-page archive-page"><p className="kicker">Search</p><h1>{query ? `Results for “${query}”` : 'Find a story'}</h1><form className="search-form" action="/search"><input name="q" defaultValue={query} placeholder="Search stories" /><button className="button button--primary">Search</button></form><section className="reader-grid">{data.data.map(article => <ArticleTile article={article} key={article._id} />)}</section></main>
}

export function About() {
  return <main className="reader-page about-page"><p className="kicker">About Esther</p><h1>A writing room for a considered life.</h1><p>Esther is a personal publication for the stories that deserve more than a passing glance.</p><Link className="button button--primary" to="/studio">Open the writing desk <Share2 size={16} /></Link></main>
}
