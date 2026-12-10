import { Route, Routes } from 'react-router-dom'
import { Footer, Header, InstallAppButton } from './components'
import { About, Archive, ArticlePage, CategoryPage, Home, SearchPage } from './pages'
import { ArticleEditor, Login, StudioArticleDetail, StudioArticles, StudioDashboard, StudioLayout, StudioSettings } from './studio'

function Public({ children }: { children: React.ReactNode }) {
  return <div className="reader-app"><Header />{children}<Footer /><InstallAppButton /></div>
}

function NotFound() {
  return <Public><main className="reader-page empty-page"><p className="kicker">404</p><h1>This page has wandered off.</h1></main></Public>
}

export default function App() {
  return <Routes>
    <Route path="/" element={<Public><Home /></Public>} />
    <Route path="/blog/:slug" element={<Public><ArticlePage /></Public>} />
    <Route path="/archive" element={<Public><Archive /></Public>} />
    <Route path="/category/:category" element={<Public><CategoryPage /></Public>} />
    <Route path="/search" element={<Public><SearchPage /></Public>} />
    <Route path="/about" element={<Public><About /></Public>} />
    <Route path="/studio/login" element={<Login />} />
    <Route path="/studio" element={<StudioLayout />}>
      <Route index element={<StudioDashboard />} />
      <Route path="articles" element={<StudioArticles />} />
      <Route path="articles/new" element={<ArticleEditor />} />
      <Route path="articles/:id" element={<StudioArticleDetail />} />
      <Route path="articles/:id/edit" element={<ArticleEditor />} />
      <Route path="settings" element={<StudioSettings />} />
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes>
}
