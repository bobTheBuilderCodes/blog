import { FormEvent, useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Eye,
  FileText,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Settings,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { BrandMark, ShareBar, ThemeToggle } from "./components";
import { api } from "./lib/api";
import { slugify } from "./lib/utils";
import type { Article, Comment, Cover } from "./types";

const DEFAULT_AUTHOR = { name: "Esther" };
const htmlText = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const statusDate = (value?: string) =>
  value
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
        new Date(value)
      )
    : "Edited just now";

function useStudioAuth() {
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  useEffect(() => {
    const check = () =>
      api
        .adminMe()
        .then((value) => setEmail(value.email))
        .catch(() => setEmail(""))
        .finally(() => setReady(true));
    check();
    window.addEventListener("esther-auth-change", check);
    return () => window.removeEventListener("esther-auth-change", check);
  }, []);
  return { ready, email, setEmail };
}

function StudioNav() {
  const items = [
    { to: "/studio/articles", label: "Posts", icon: LayoutGrid },
    { to: "/studio/articles/new", label: "Write", icon: Plus },
    { to: "/studio/settings", label: "Profile", icon: UserRound },
  ];
  return (
    <nav className="desk-nav" aria-label="Writing desk navigation">
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `desk-nav__item${isActive ? " desk-nav__item--active" : ""}`
          }
        >
          <Icon size={22} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function StudioLayout() {
  const { ready, email, setEmail } = useStudioAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const composing = /^\/studio\/articles\/(new|[^/]+\/edit)$/.test(pathname);
  const focused = composing || pathname === "/studio/settings";
  if (!ready)
    return <main className="studio-loading">Opening your writing desk…</main>;
  if (!email) return <Login />;
  const logout = async () => {
    await api.logout();
    setEmail("");
    navigate("/studio/login", { replace: true });
  };
  return (
    <div className={`studio-app${focused ? " studio-app--focused" : ""}${composing ? " studio-app--composing" : ""}`}>
      {!focused && (
        <header className="desk-header">
          <BrandMark />
          <div className="desk-header__actions">
            <ThemeToggle />
            <button
              className="icon-button"
              type="button"
              onClick={logout}
              aria-label="Log out"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>
      )}
      <main className={`desk-main${focused ? " desk-main--focused" : ""}${composing ? " desk-main--composer" : ""}`}>
        <Outlet />
      </main>
      {!focused && <StudioNav />}
    </div>
  );
}

export function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "bob.esther@gmail.com",
    password: "bobandesther",
  });
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await api.login(form);
      navigate("/studio/articles", { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in.");
    }
  };
  return (
    <main className="login-screen">
      <header className="login-screen__brand">
        <BrandMark />
        <span>The writing app</span>
        <ThemeToggle />
      </header>
      <section className="login-hero">
        <p>A little space to write</p>
        <h2>
          Make room
          <br />
          for your words.
        </h2>
        <span>A home for the stories you want to share.</span>
        <i aria-hidden="true">＋</i>
      </section>
      <form className="login-form" onSubmit={submit}>
        <h2>Welcome back</h2>
        <p>Sign in to start writing.</p>
        <label>
          Email address
          <input
            type="email"
            value={form.email}
            onChange={(event) =>
              setForm({ ...form, email: event.target.value })
            }
            required
          />
        </label>
        <label>
          Password
          <span className="password-field">
            <input
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label="Show password"
            >
              <Eye size={20} />
            </button>
          </span>
        </label>
        <button className="forgot" type="button">
          Forgot password?
        </button>
        {error && <p className="form-error">{error}</p>}
        <button className="button button--primary login-submit" type="submit">
          → &nbsp; Sign in
        </button>
        <small>
          New to Esther? <b>Create an account</b>
        </small>
      </form>
    </main>
  );
}

function PostCard({ article }: { article: Article }) {
  return (
    <Link
      to={`/studio/articles/${article._id}`}
      className={`post-card${
        article.coverImage?.url ? "" : " post-card--text-only"
      }`}
    >
      {article.coverImage?.url ? (
        <img
          src={article.coverImage.url}
          alt={article.coverImage.alt || article.title}
        />
      ) : (
        <span className="post-card__placeholder">
          <FileText size={24} />
        </span>
      )}
      <div className="post-card__content">
        <div className="post-card__meta">
          <span
            className={`status ${
              article.status === "published" ? "status--published" : ""
            }`}
          >
            {article.status === "published" ? "Published" : "Draft"}
          </span>
          <span>{statusDate(article.publishedAt || article.updatedAt)}</span>
        </div>
        <h2>{article.title}</h2>
        <span className="post-card__stats">
          <Heart size={16} /> {article.likesCount}
          <MessageCircle size={16} /> {article.commentsCount}
        </span>
      </div>
      <MoreHorizontal className="post-card__more" size={22} />
    </Link>
  );
}

function PostsDesk() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api
      .adminArticles()
      .then(setArticles)
      .finally(() => setLoading(false));
  }, []);
  const shown = articles.filter(
    (article) => filter === "all" || article.status === filter
  );
  return (
    <section className="posts-desk">
      <p className="kicker">Writer’s desk</p>
      <h1>Your posts</h1>
      <p className="posts-desk__subtitle">
        Write, publish, and keep track of your stories.
      </p>
      <Link
        className="button button--primary new-post"
        to="/studio/articles/new"
      >
        <Plus size={23} /> New post
      </Link>
      <div className="filter-pills" role="tablist">
        <button
          className={filter === "all" ? "is-active" : ""}
          onClick={() => setFilter("all")}
        >
          All posts
        </button>
        <button
          className={filter === "published" ? "is-active" : ""}
          onClick={() => setFilter("published")}
        >
          Published
        </button>
        <button
          className={filter === "draft" ? "is-active" : ""}
          onClick={() => setFilter("draft")}
        >
          Drafts
        </button>
      </div>
      <div className="post-list">
        {loading ? (
          <p className="muted">Loading your posts…</p>
        ) : shown.length ? (
          shown.map((article) => (
            <PostCard article={article} key={article._id} />
          ))
        ) : (
          <div className="posts-empty">
            <FileText size={30} />
            <h2>No posts here yet.</h2>
            <p>Start with whatever has been on your mind.</p>
          </div>
        )}
      </div>
    </section>
  );
}

export function StudioDashboard() {
  return <PostsDesk />;
}
export function StudioArticles() {
  return <PostsDesk />;
}

function RichTextEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value)
      ref.current.innerHTML = value;
  }, [value]);
  const update = () => onChange(ref.current?.innerHTML || "");
  const execute = (command: string, argument?: string) => {
    ref.current?.focus();
    document.execCommand(command, false, argument);
    update();
  };
  const addLink = () => {
    const url = window.prompt("Paste the link URL");
    if (url) execute("createLink", url);
  };
  return (
    <div className="post-editor">
      <div
        className="post-editor__canvas"
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        data-placeholder="My womannnnn, share what's on your mind..."
        onInput={update}
        role="textbox"
        aria-multiline="true"
        spellCheck
      />
      <div
        className="post-editor__toolbar"
        role="toolbar"
        aria-label="Formatting controls"
      >
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => execute("bold")}
        >
          <b>B</b>
        </button>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => execute("italic")}
        >
          <i>I</i>
        </button>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => execute("formatBlock", "h2")}
        >
          H<sub>2</sub>
        </button>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => execute("insertUnorderedList")}
        >
          ☷
        </button>
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={addLink}
        >
          <Link2 />
        </button>
      </div>
    </div>
  );
}

type Draft = Pick<
  Article,
  "title" | "content" | "coverImage" | "status" | "slug"
>;
const blankDraft: Draft = { title: "", content: "", status: "draft", slug: "" };

export function ArticleEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 7000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!id) return;
    api
      .adminArticles()
      .then((items) => {
        const existing = items.find((item) => item._id === id);
        if (existing)
          setDraft({
            title: existing.title,
            content: existing.content,
            coverImage: existing.coverImage,
            status: existing.status,
            slug: existing.slug,
          });
        else setNotice("That post could not be found.");
      })
      .catch((reason) =>
        setNotice(
          reason instanceof Error ? reason.message : "Could not load post."
        )
      )
      .finally(() => setLoading(false));
  }, [id]);
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const uploadCover = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    setNotice("Uploading cover image…");
    try {
      const image = await api.upload(file);
      update("coverImage", {
        ...image,
        alt: draft.title.trim() || "Cover image",
      });
      setNotice("Cover image added.");
    } catch (reason) {
      setNotice(
        reason instanceof Error ? reason.message : "Could not upload the image."
      );
    } finally {
      setUploading(false);
    }
  };
  const save = async (status: "draft" | "published") => {
    const content = htmlText(draft.content);
    if (draft.title.trim().length < 3 || content.length < 3) {
      setNotice("Add a title and your story before saving.");
      return;
    }
    setSaving(true);
    try {
      const title = draft.title.trim();
      const payload = {
        title,
        content: draft.content,
        coverImage: draft.coverImage
          ? { ...draft.coverImage, alt: title }
          : undefined,
        status,
        slug: draft.slug || slugify(title),
        excerpt: content.slice(0, 260),
        category: "Stories",
        author: DEFAULT_AUTHOR,
        tags: [],
        featured: false,
      };
      const saved = await api.saveArticle(payload, id);
      setDraft((current) => ({
        ...current,
        status: saved.status,
        slug: saved.slug,
      }));
      setNotice(
        status === "published"
          ? "Your post is published."
          : "Draft saved just now."
      );
      if (!id)
        navigate(`/studio/articles/${saved._id}/edit`, { replace: true });
    } catch (reason) {
      setNotice(
        reason instanceof Error ? reason.message : "Could not save post."
      );
    } finally {
      setSaving(false);
    }
  };
  if (loading)
    return <section className="editor-loading">Loading your post…</section>;
  const isPublished = draft.status === "published";
  return (
    <section className="post-composer">
      <header className="composer-header">
        <Link
          to="/studio/articles"
          className="icon-button"
          aria-label="Back to posts"
        >
          <ArrowLeft />
        </Link>
        <h1>{id ? "Edit post" : "New post"}</h1>
        <button
          className="icon-button"
          type="button"
          onClick={() => setPreview(true)}
          aria-label="Preview post"
        >
          <Eye />
        </button>
      </header>
      <label
        className={
          draft.coverImage?.url
            ? "cover-select cover-select--image"
            : "cover-select"
        }
      >
        {draft.coverImage?.url ? (
          <>
            <img
              src={draft.coverImage.url}
              alt={draft.coverImage.alt || draft.title}
            />
            <span>
              <ImageIcon size={20} /> Change cover
            </span>
          </>
        ) : (
          <>
            <ImageIcon size={28} />
            <strong>
              {uploading ? "Uploading cover…" : "Add a cover image"}
            </strong>
          </>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={(event) => uploadCover(event.target.files?.[0])}
          disabled={uploading}
        />
      </label>
      <label className="composer-field">
        <span>Post title</span>
        <input
          value={draft.title}
          placeholder="Give your post a title"
          onChange={(event) => update("title", event.target.value)}
        />
      </label>
      <section className="composer-story">
        <span>Story</span>
        <RichTextEditor
          value={draft.content}
          onChange={(value) => update("content", value)}
        />
      </section>
      <footer className="composer-actions">
        <button
          className="button button--secondary"
          disabled={saving}
          onClick={() => save("draft")}
        >
          Save draft
        </button>
        <button
          className="button button--primary"
          disabled={saving}
          onClick={() => save("published")}
        >
          {saving ? (
            "Saving…"
          ) : (
            <>
              {isPublished ? <Check size={19} /> : "→"}{" "}
              {isPublished ? "Update post" : "Publish post"}
            </>
          )}
        </button>
      </footer>
      {preview && (
        <div className="sheet-backdrop" onClick={() => setPreview(false)}>
          <section
            className="post-preview"
            role="dialog"
            aria-modal="true"
            aria-label="Post preview"
            onClick={(event) => event.stopPropagation()}
          >
            <header>
              <span className="kicker">Preview</span>
              <button
                className="icon-button"
                type="button"
                onClick={() => setPreview(false)}
                aria-label="Close preview"
              >
                <X />
              </button>
            </header>
            {draft.coverImage?.url && (
              <img
                src={draft.coverImage.url}
                alt={draft.coverImage.alt || draft.title}
              />
            )}
            <h2>{draft.title || "Your post title"}</h2>
            <div
              className="article-copy"
              dangerouslySetInnerHTML={{
                __html: draft.content || "<p>Your story will appear here.</p>",
              }}
            />
          </section>
        </div>
      )}
      {notice && (
        <p className="toast composer-toast" role="status">
          {notice}
        </p>
      )}
    </section>
  );
}

export function StudioArticleDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [article, setArticle] = useState<Article>();
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => {
    api
      .adminArticles()
      .then((items) => setArticle(items.find((item) => item._id === id)))
      .catch(() => setArticle(undefined));
  }, [id]);
  if (!article)
    return <section className="editor-loading">Loading your post…</section>;
  const deletePost = async () => {
    setDeleting(true);
    try {
      await api.deleteArticle(article._id);
      navigate("/studio/articles", { replace: true });
    } finally {
      setDeleting(false);
    }
  };
  return (
    <section className="studio-post-view">
      <header className="composer-header">
        <Link
          to="/studio/articles"
          className="icon-button"
          aria-label="Back to posts"
        >
          <ArrowLeft />
        </Link>
        <h1>Post</h1>
        <ShareBar article={article} />
      </header>
      <span
        className={`status ${
          article.status === "published" ? "status--published" : ""
        }`}
      >
        {article.status === "published" ? "Published" : "Draft"}
      </span>
      {article.coverImage?.url && (
        <img
          className="studio-post-view__cover"
          src={article.coverImage.url}
          alt={article.coverImage.alt || article.title}
        />
      )}
      <p className="kicker">Post title</p>
      <h2>{article.title}</h2>
      <p className="kicker">Story</p>
      <div
        className="article-copy"
        dangerouslySetInnerHTML={{ __html: article.content }}
      />
      <footer className="studio-post-view__actions">
        <Link
          className="button button--primary"
          to={`/studio/articles/${article._id}/edit`}
        >
          Edit post
        </Link>
        <button
          className="button button--danger"
          onClick={() => setConfirmDelete(true)}
        >
          <Trash2 size={18} /> Delete
        </button>
      </footer>
      {confirmDelete && (
        <div className="sheet-backdrop">
          <section
            className="action-sheet delete-sheet"
            role="dialog"
            aria-modal="true"
          >
            <div className="action-sheet__heading">
              <span className="delete-icon">
                <Trash2 />
              </span>
              <button
                className="icon-button"
                onClick={() => setConfirmDelete(false)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>
            <h2>Delete this post?</h2>
            <p>
              “{article.title}” will be removed from your blog. Its public link
              will stop working. This can’t be undone.
            </p>
            <div className="sheet-actions">
              <button
                className="button button--secondary"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
              <button
                className="button button--danger"
                disabled={deleting}
                onClick={deletePost}
              >
                <Trash2 size={18} /> {deleting ? "Deleting…" : "Delete post"}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

export function StudioSettings() {
  const [name, setName] = useState(
    () => localStorage.getItem("esther-author-name") || "Esther"
  );
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 7000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const save = (event: FormEvent) => {
    event.preventDefault();
    localStorage.setItem("esther-author-name", name);
    setNotice("Profile saved.");
  };
  return (
    <section className="profile-page">
      <header className="composer-header">
        <Link
          to="/studio/articles"
          className="icon-button"
          aria-label="Back to posts"
        >
          <ArrowLeft />
        </Link>
        <h1>Profile</h1>
        <span className="icon-button icon-button--ghost" />
      </header>
      <div className="profile-page__hero">
        <p className="kicker">Your writing space</p>
        <h1>{name}</h1>
        <p>A quiet place to make room for your words.</p>
      </div>
      <form onSubmit={save} className="profile-form">
        <label>
          Display name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={80}
          />
        </label>
        <label>
          About you
          <textarea
            defaultValue="Writer, observer, and keeper of small things."
            rows={4}
          />
        </label>
        <label className="profile-switch">
          <span>
            <strong>Reader comments</strong>
            <small>Let readers respond to your published posts.</small>
          </span>
          <input type="checkbox" defaultChecked />
        </label>
        <button className="button button--primary">Save changes</button>
      </form>
      {notice && (
        <p className="toast" role="status">
          {notice}
        </p>
      )}
    </section>
  );
}
