import type { Article, Comment, PageResult, Category } from '../types'

// Production uses the hosted service. Set VITE_API_URL only when deliberately
// pointing a local build at a different API.
const base = import.meta.env.VITE_API_URL || 'https://blog-server-1nif.onrender.com'
const demoAdmin = { email: 'bob.esther@gmail.com', password: 'bobandesther' }
async function request<T>(path:string, options:RequestInit = {}): Promise<T> {
  let res:Response
  const hasJsonBody=Boolean(options.body)&&!(options.body instanceof FormData)
  const headers={...(hasJsonBody?{'Content-Type':'application/json'}:{}),...(options.headers||{})}
  try { res = await fetch(`${base}/api${path}`, { credentials:'include', headers, ...options }) } catch { throw new Error('The publication service could not be reached. Check the hosted API URL and its CORS configuration.') }
  const isJson=res.headers.get('content-type')?.includes('application/json')
  const body = isJson ? await res.json().catch(() => ({ message:'Something went wrong.' })) : { message:'The publication service returned an invalid response. Check VITE_API_URL or the development API proxy.' }
  if (!isJson) throw new Error(body.message)
  if (!res.ok) throw new Error(body.message || 'Request failed')
  return body
}
export const api = {
  articles: (params = '') => request<PageResult<Article>>(`/articles${params}`),
  article: (slug:string) => request<Article>(`/articles/${slug}`),
  search: (q:string) => request<PageResult<Article>>(`/articles/search?q=${encodeURIComponent(q)}`),
  related: (id:string) => request<Article[]>(`/articles/${id}/related`),
  comments: (id:string) => request<Comment[]>(`/articles/${id}/comments`),
  postComment: (id:string, data:{name:string;content:string}) => request<Comment>(`/articles/${id}/comments`, {method:'POST',body:JSON.stringify(data)}),
  like: (id:string, visitorId:string) => request<{likesCount:number}>(`/articles/${id}/like`, {method:'POST',body:JSON.stringify({visitorId})}),
  unlike: (id:string, visitorId:string) => request<{likesCount:number}>(`/articles/${id}/like`, {method:'DELETE',body:JSON.stringify({visitorId})}),
  categories: () => request<Category[]>('/categories'),
  adminMe: async () => {
    try { return await request<{email:string}>('/admin/me') }
    catch { const email=sessionStorage.getItem('esther-demo-admin'); if(!email) throw new Error('Sign in is required.'); return {email} }
  },
  login: async (data:{email:string;password:string}) => {
    try {
      const account=await request<{email:string}>('/admin/login',{method:'POST',body:JSON.stringify(data)})
      sessionStorage.setItem('esther-demo-admin',account.email)
      window.dispatchEvent(new Event('esther-auth-change'))
      return account
    } catch (serverError) {
      if(data.email.toLowerCase()!==demoAdmin.email || data.password!==demoAdmin.password) throw serverError
      sessionStorage.setItem('esther-demo-admin',demoAdmin.email)
      window.dispatchEvent(new Event('esther-auth-change'))
      return {email:demoAdmin.email}
    }
  },
  logout: async () => { try { await request<void>('/admin/logout',{method:'POST'}) } catch {} sessionStorage.removeItem('esther-demo-admin'); window.dispatchEvent(new Event('esther-auth-change')) },
  adminArticles: () => request<Article[]>('/admin/articles'),
  saveArticle: (data:Partial<Article>, id?:string) => request<Article>(`/admin/articles${id?`/${id}`:''}`,{method:id?'PUT':'POST',body:JSON.stringify(data)}),
  deleteArticle: (id:string) => request<void>(`/admin/articles/${id}`,{method:'DELETE'}),
  setStatus: (id:string, status:'publish'|'unpublish') => request<Article>(`/admin/articles/${id}/${status}`,{method:'PATCH'}),
  adminComments: () => request<Comment[]>('/admin/comments'),
  updateComment: (id:string,status:string) => request<Comment>(`/admin/comments/${id}`,{method:'PATCH',body:JSON.stringify({status})}),
  deleteComment: (id:string) => request<void>(`/admin/comments/${id}`,{method:'DELETE'}),
  upload: async (image:File) => {
    const form=new FormData(); form.append('image',image)
    let res:Response
    try { res=await fetch(`${base}/api/admin/uploads`,{method:'POST',credentials:'include',body:form}) }
    catch { throw new Error('The image service could not be reached. Check the API connection and try again.') }
    const body=await res.json().catch(()=>({message:'The image service returned an invalid response.'}))
    if(!res.ok) throw new Error(body.message||'Could not upload this image.')
    if(!body.url) throw new Error('The image service did not return an image URL.')
    return body as {url:string;alt:string;width?:number;height?:number}
  }
}
