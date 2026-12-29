import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ChangeEvent } from 'react'
import { supabase } from './lib/supabase'
import PdfPreview from './PdfPreview'
import { Atom, BookOpen, Video, FileText, ClipboardList, LogIn, LogOut, Menu, X, ArrowUpRight, ShieldCheck, GraduationCap, Mail, Lock, Plus, RefreshCw, Upload, Trash2, Pencil, Check, CircleHelp, Trophy, UserRound, MessageSquare, Heart, Eye, EyeOff, RotateCcw, Play, Clock3, Sparkles, Share2, Bell, BellOff } from 'lucide-react'

type Tab = 'home' | 'posts' | 'notes' | 'videos' | 'resources' | 'quizzes' | 'about' | 'contact' | 'reviews' | 'terms' | 'privacy' | 'account' | 'admin'
type Row = Record<string, any>
type ContentKey = 'notes' | 'videos' | 'resources' | 'quizzes'

const VAPID_PUBLIC_KEY = 'BIM4FbyLYCoib1bATdk9QsKOgFid5tpDKmWpeZ5G_S4t_Roe0XHL5Jhxlmy6cl-fQq-IU4SQamMCBciC1zPbMoI'
const base64UrlToUint8Array = (value: string) => {
  const padding = '='.repeat((4 - value.length % 4) % 4)
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  const bytes = new Uint8Array(raw.length)
  for (let index = 0; index < raw.length; index++) bytes[index] = raw.charCodeAt(index)
  return bytes
}
const tableFor: Record<ContentKey, string> = { notes: 'notes', videos: 'video_lessons', resources: 'resources', quizzes: 'quizzes' }
const labelFor: Record<ContentKey, string> = { notes: 'Notes', videos: 'Video lessons', resources: 'Resources', quizzes: 'Quizzes' }
const nav: { id: Tab; label: string }[] = [
  { id: 'notes', label: 'Notes' }, { id: 'videos', label: 'Video lessons' },
  { id: 'resources', label: 'Resources' }, { id: 'quizzes', label: 'Quizzes' },
  { id: 'posts', label: 'Posts' }, { id: 'about', label: 'About Suraj Sir' },
  { id: 'contact', label: 'Contact' }, { id: 'reviews', label: 'Reviews' }
]
const tabPath: Record<Tab, string> = {
  home: '/', posts: '/posts', notes: '/notes', videos: '/videos', resources: '/resources',
  quizzes: '/quizzes', about: '/about', contact: '/contact', reviews: '/reviews',
  terms: '/terms', privacy: '/privacy', account: '/account', admin: '/admin.html'
}
const tabFromPath = (pathname: string): Tab => {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  const entry = (Object.entries(tabPath) as [Tab, string][]).find(([, route]) => route === path)
  return entry?.[0] || 'home'
}
const seoByTab: Record<Tab, { title: string; description: string }> = {
  home: {
    title: 'Physics by Suraj Bhardwaj | Concept to Clarity',
    description: 'Learn Physics with Suraj Bhardwaj. Explore concept-based lessons, notes, worksheets, video lessons, study resources and quizzes for school and competitive-exam students.'
  },
  posts: {
    title: 'Physics Updates & Posts | Physics by Suraj Bhardwaj',
    description: 'Read announcements, learning updates and posts from Suraj Bhardwaj. Like, comment and share with the PSB student community.'
  },
  notes: {
    title: 'Physics Notes & Worksheets | Physics by Suraj Bhardwaj',
    description: 'Explore Physics notes and worksheets shared by Suraj Bhardwaj, with topic-focused study material to support clear concepts and exam preparation.'
  },
  videos: {
    title: 'Physics Video Lessons | Physics by Suraj Bhardwaj',
    description: 'Watch Physics video lessons by Suraj Bhardwaj and strengthen your understanding with clear, concept-based explanations.'
  },
  resources: {
    title: 'Physics Study Resources | Physics by Suraj Bhardwaj',
    description: 'Find Physics study resources and learning materials shared by Suraj Bhardwaj for school and competitive-exam preparation.'
  },
  quizzes: {
    title: 'Physics Quizzes & Timed Tests | Physics by Suraj Bhardwaj',
    description: 'Practise Physics with quizzes and timed tests from Suraj Bhardwaj. Review topics, test understanding and build exam confidence.'
  },
  about: {
    title: 'About Suraj Bhardwaj | Physics Teacher & Science Educator',
    description: 'Meet Suraj Bhardwaj, a Physics teacher and science educator focused on conceptual clarity, logical thinking and activity-based learning.'
  },
  contact: {
    title: 'Contact Suraj Bhardwaj | Physics by Suraj Bhardwaj',
    description: 'Contact Suraj Bhardwaj about Physics classes, learning resources, study material or questions about the PSB learning website.'
  },
  reviews: {
    title: 'Student Reviews | Physics by Suraj Bhardwaj',
    description: 'Read student reviews about learning Physics with Suraj Bhardwaj and the PSB learning resources.'
  },
  terms: {
    title: 'Terms & Conditions | Physics by Suraj Bhardwaj',
    description: 'Terms for using the Physics by Suraj Bhardwaj learning website, accounts, study materials and phone notifications.'
  },
  privacy: {
    title: 'Privacy Policy | Physics by Suraj Bhardwaj',
    description: 'How Physics by Suraj Bhardwaj handles student account details, learning activity, optional email updates and phone push notifications.'
  },
  account: {
    title: 'Student Account | Physics by Suraj Bhardwaj',
    description: 'Sign in or create your student account to access learning material and quizzes on Physics by Suraj Bhardwaj.'
  },
  admin: {
    title: 'Teacher Admin | Physics by Suraj Bhardwaj',
    description: 'Secure teacher workspace for managing published notes, videos, resources and quizzes on Physics by Suraj Bhardwaj.'
  }
}
const emptyForm = { type: 'note', title: '', description: '', subject: 'Physics', grade_label: 'Class 12', topic: '', url: '', duration: '20', assessment_type: 'quiz', available_from: '', available_until: '' }
const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'image/png', 'image/jpeg']
const uploadMimeByExtension: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png'
}
const getUploadMimeType = (selectedFile: File) => {
  const declaredType = selectedFile.type.trim().toLowerCase()
  if (allowedTypes.includes(declaredType)) return declaredType
  const extension = selectedFile.name.split('.').pop()?.toLowerCase() || ''
  return uploadMimeByExtension[extension] || ''
}
const uploadFailureMessage = (error: unknown) => {
  const message = String((error as { message?: string })?.message || error || 'Unknown upload error')
  if (/row.level security|permission denied|not authorised|not authorized|unauthori[sz]ed|forbidden|\b403\b/i.test(message)) {
    return 'Upload blocked: this account does not have teacher upload permission. Sign in with the approved teacher account.'
  }
  if (/mime|content.?type|not allowed.*type/i.test(message)) {
    return 'This file format is not supported. Choose a PDF, Word, PowerPoint, JPG or PNG file.'
  }
  if (/too large|exceed.*limit|payload too large|file size/i.test(message)) {
    return 'This file exceeds the 50 MB upload limit. Compress it or choose a smaller file.'
  }
  if (/network|fetch failed|timeout|load failed|offline/i.test(message)) {
    return 'Upload could not complete because of a network problem. Check your connection and try again.'
  }
  return 'Could not publish this material: ' + message
}

function PSBMark({ small = false }: { small?: boolean }) {
  return <span className={small ? 'psb-mark psb-mark-small' : 'psb-mark'} aria-label="PSB logo">
    <img className="psb-logo-image" src="/psb-logo-transparent.webp" alt="" />
  </span>
}
function GoogleBrandMark() {
  return <svg className="google-mark" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11c-.5 2.5-1.9 4.6-4 6v5h6.5c3.8-3.5 6.1-8.6 6.1-14.6z"/>
    <path fill="#34A853" d="M24 44c5.4 0 9.9-1.8 13.2-4.9l-6.5-5c-1.8 1.2-4 2-6.7 2-5.2 0-9.6-3.5-11.2-8.2H6.1v5.2C9.4 39.6 16.2 44 24 44z"/>
    <path fill="#FBBC05" d="M12.8 27.9c-.4-1.2-.7-2.5-.7-3.9s.2-2.7.7-3.9v-5.2H6.1C4.7 17.7 4 20.7 4 24s.8 6.3 2.1 9.1l6.7-5.2z"/>
    <path fill="#EA4335" d="M24 11.9c2.9 0 5.5 1 7.6 3l5.7-5.7C33.8 5.9 29.3 4 24 4 16.2 4 9.4 8.4 6.1 14.9l6.7 5.2c1.6-4.7 6-8.2 11.2-8.2z"/>
  </svg>
}
function getVideoEmbedUrl(raw: string) {
  try {
    const url = new URL(raw)
    const host = url.hostname.replace(/^www\./, '').toLowerCase()
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0]
      return id ? 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&modestbranding=1' : raw
    }
    if (host.endsWith('youtube.com')) {
      const id = url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1]
      return id ? 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&modestbranding=1' : raw
    }
    if (host.endsWith('vimeo.com')) {
      const id = url.pathname.split('/').filter(Boolean).pop()
      return id && /^\d+$/.test(id) ? 'https://player.vimeo.com/video/' + id : raw
    }
    return raw
  } catch {
    return raw
  }
}
function isDirectVideoUrl(raw: string) {
  return /\.(mp4|webm|ogg|m3u8)(?:[?#]|$)/i.test(raw)
}

export default function App() {
  const [tab, setTab] = useState<Tab>(() => tabFromPath(window.location.pathname))
  const [mobile, setMobile] = useState(false)
  const [quizClock, setQuizClock] = useState(Date.now())
  const [session, setSession] = useState<any>(null)
  const [staff, setStaff] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState(() => {
    try { return window.localStorage.getItem('psb-pending-verification-email') || '' }
    catch { return '' }
  })
  const [verificationCheckBusy, setVerificationCheckBusy] = useState(false)
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [studentClass, setStudentClass] = useState('12')
  const [busy, setBusy] = useState(false)
  const authRequestInFlight = useRef(false)
  const [notice, setNotice] = useState('')
  const [posts, setPosts] = useState<Row[]>([])
  const [postComments, setPostComments] = useState<Row[]>([])
  const [myPostLikes, setMyPostLikes] = useState<Row[]>([])
  const [postDraft, setPostDraft] = useState({ body: '', image_url: '', is_published: true })
  const [editingPostId, setEditingPostId] = useState('')
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({})
  const [rows, setRows] = useState<Record<ContentKey, Row[]>>({ notes: [], videos: [], resources: [], quizzes: [] })
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [file, setFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [contact, setContact] = useState({ name: '', email: '', subject: '', message: '', class_level: '' })
  const [activeQuiz, setActiveQuiz] = useState<Row | null>(null)
  const [quizQuestions, setQuizQuestions] = useState<Row[]>([])
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [quizAttempt, setQuizAttempt] = useState<Row | null>(null)
  const [quizTimeLeft, setQuizTimeLeft] = useState(0)
  const answersRef = useRef<Record<string, number>>({})
  const saveAnswersChainRef = useRef<Promise<unknown>>(Promise.resolve())
  const quizSubmittingRef = useRef(false)
  const [quizResult, setQuizResult] = useState<Row | null>(null)
  const [selectedQuizId, setSelectedQuizId] = useState('')
  const [questionForm, setQuestionForm] = useState({ prompt: '', options: ['', '', '', ''], correct: 0, explanation: '' })
  const [messages, setMessages] = useState<Row[]>([])
  const [submissions, setSubmissions] = useState<Row[]>([])
  const [editing, setEditing] = useState<Row | null>(null)
  const [profile, setProfile] = useState({ full_name: '', class_level: '12', phone: '' })
  const [history, setHistory] = useState<Row[]>([])
  const [recovering, setRecovering] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [pushEnabled, setPushEnabled] = useState(false)
  const [pushBusy, setPushBusy] = useState(false)
  const [pushStatusLoaded, setPushStatusLoaded] = useState(false)
  const [pushPromptVisible, setPushPromptVisible] = useState(false)
  const [emailUpdatesEnabled, setEmailUpdatesEnabled] = useState(false)
  const [emailUpdatesBusy, setEmailUpdatesBusy] = useState(false)
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [pushUpdatesConsent, setPushUpdatesConsent] = useState(false)
  const [reviews, setReviews] = useState<Row[]>([])
  const [reviewDraft, setReviewDraft] = useState({ rating: 5, comment: '' })
  const [reviewLoading, setReviewLoading] = useState(false)
  const [hasReviewed, setHasReviewed] = useState(false)
  const [showSplash, setShowSplash] = useState(true)
  const [showNewYearGreeting, setShowNewYearGreeting] = useState(false)
  const [sharedResource, setSharedResource] = useState<Row | null>(null)
  const [sharePageLoading, setSharePageLoading] = useState(false)
  const [sharePageError, setSharePageError] = useState('')
  const [shareFileLoading, setShareFileLoading] = useState(false)
  const [shareFileUrl, setShareFileUrl] = useState('')
  const [shareFileName, setShareFileName] = useState('')
  const [shareFileType, setShareFileType] = useState('')
  const [shareVideoUrl, setShareVideoUrl] = useState('')
  const [shareExternalUrl, setShareExternalUrl] = useState('')
  const [activeMaterial, setActiveMaterial] = useState<Row | null>(null)
  const [materialUrl, setMaterialUrl] = useState('')
  const [materialLoading, setMaterialLoading] = useState(false)
  const [materialError, setMaterialError] = useState('')
  const resourceShareCode = window.location.pathname.match(/^\/r\/(psb-[A-Za-z0-9_-]{16})\/?$/)?.[1] || ''
  const contentShareCode = window.location.pathname.match(/^\/s\/(psb-[A-Za-z0-9_-]{16})\/?$/)?.[1] || ''
  const userEmail = session?.user?.email || ''

  const notify = (message: string) => setNotice(message)
  const dispatchEmailUpdate = async (type: 'post' | 'note' | 'video' | 'resource' | 'quiz', id: string) => {
    if (!supabase || !id) return null
    try {
      const { data, error } = await supabase.functions.invoke('psb-email-notifications', {
        body: { type, id }
      })
      if (error) {
        console.warn('Email update could not be sent:', error.message)
        return null
      }
      if (data?.error) {
        console.warn('Email update was not sent:', data.error)
        return null
      }
      return data as { attempted?: number; sent?: number; failed?: number } 
    } catch (error) {
      console.warn('Email update request failed:', error)
      return null
    }
  }
  const updateEmailPreference = async () => {
    if (!supabase || !session?.user) return
    const nextEnabled = !emailUpdatesEnabled
    setEmailUpdatesBusy(true)
    const { error } = await supabase.from('email_notification_preferences').upsert({
      user_id: session.user.id,
      enabled: nextEnabled,
      consented_at: nextEnabled ? new Date().toISOString() : null,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' })
    setEmailUpdatesBusy(false)
    if (error) return notify('Could not update email preferences: ' + error.message)
    setEmailUpdatesEnabled(nextEnabled)
    notify(nextEnabled
      ? 'Email study updates enabled. New posts and published learning material will be sent to your email.'
      : 'Email study updates turned off.')
  }
  const clearVerifiedPendingEmail = (user: any) => {
    if (!user?.email_confirmed_at) return false
    const verifiedEmail = String(user.email || '').trim().toLowerCase()
    let pendingEmail = ''
    try { pendingEmail = window.localStorage.getItem('psb-pending-verification-email') || '' }
    catch { /* Storage may be unavailable in private browsing. */ }
    if (pendingEmail && pendingEmail.trim().toLowerCase() !== verifiedEmail) return false
    try { window.localStorage.removeItem('psb-pending-verification-email') }
    catch { /* State still clears for the current page. */ }
    setPendingVerificationEmail('')
    setPassword('')
    setAuthMode('signin')
    return true
  }
  const authErrorMessage = (error: any) => {
    const message = String(error?.message || 'Authentication failed.')
    const code = String(error?.code || '')
    if (error?.status === 429 || code.includes('rate_limit') || /rate limit|too many requests|only request this after/i.test(message)) {
      return 'The email service has reached its sending limit. Please wait before trying again. Repeated taps will not help. The site administrator needs to enable a custom email service.'
    }
    if (code === 'invalid_credentials') {
      return 'Email or password is incorrect. If you just created this account, verify your email first and then sign in.'
    }
    if (code === 'email_not_confirmed' || /email not confirmed/i.test(message)) {
      return 'Please open the verification email and confirm your email address before signing in.'
    }
    if (code === 'user_already_exists') {
      return 'An account with this email already exists. Please switch to Sign in.'
    }
    return message
  }
  const changeTab = (t: Tab) => {
    const keepAdminPath = t === 'admin' || (t === 'account' && window.location.pathname.toLowerCase().endsWith('/admin.html'))
    const nextPath = keepAdminPath ? '/admin.html' : tabPath[t]
    if (window.location.pathname !== nextPath) window.history.pushState({}, '', nextPath)
    setTab(t)
    setMobile(false)
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const refreshAuth = async () => {
    if (!supabase) return
    const { data, error } = await supabase.auth.getSession()
    if (error) { notify(error.message); return }
    const s = data.session
    if (s?.user) clearVerifiedPendingEmail(s.user)
    setSession(s)
    setStaff(['teacher', 'admin'].includes(s?.user?.app_metadata?.role || ''))
    if (s?.user) {
      const { data: p } = await supabase.from('profiles').select('full_name,class_level,phone').eq('id', s.user.id).maybeSingle()
      if (p) setProfile({ full_name: p.full_name || '', class_level: String(p.class_level || '12'), phone: p.phone || '' })
    }
  }
  const loadContent = async () => {
    if (!supabase) return
    setLoading(true)
    const specs: [ContentKey, string, string][] = [
      ['notes', 'notes', 'id,title,description,grade_label,subject,topic,content,file_path,external_url,is_published,created_at'],
      ['videos', 'video_lessons', 'id,title,description,grade_label,subject,topic,video_url,thumbnail_path,is_published,created_at'],
      ['resources', 'resources', 'id,title,description,class_level,subject,resource_type,file_path,external_url,is_published,created_at'],
      ['quizzes', 'quizzes', 'id,title,description,grade_label,subject,topic,duration_minutes,assessment_type,available_from,available_until,is_published,created_at']
    ]
    const next: Record<string, Row[]> = { notes: [], videos: [], resources: [], quizzes: [] }
    for (const [key, table, fields] of specs) {
      const { data, error } = await supabase.from(table).select(fields).order('created_at', { ascending: false }).limit(100)
      if (error) { next[key] = []; console.warn('Content load failed:', table, error.message) }
      else next[key] = data || []
    }
    setRows(next as Record<ContentKey, Row[]>)
    setLoading(false)
  }
  const loadPosts = async () => {
    if (!supabase) return
    const { data, error } = await supabase
      .from('posts')
      .select('id,body,image_url,is_published,likes_count,comments_count,created_by,created_at')
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) {
      console.warn('Posts could not be loaded:', error.message)
      return
    }
    const nextPosts = data || []
    setPosts(nextPosts)
    const postIds = nextPosts.map(post => post.id)
    if (!postIds.length) {
      setPostComments([])
      setMyPostLikes([])
      return
    }
    const [commentsResult, likesResult] = await Promise.all([
      supabase.from('post_comments')
        .select('id,post_id,user_id,author_name,body,created_at')
        .in('post_id', postIds)
        .order('created_at', { ascending: true })
        .limit(500),
      session?.user
        ? supabase.from('post_likes').select('post_id,user_id').eq('user_id', session.user.id).in('post_id', postIds)
        : Promise.resolve({ data: [], error: null } as any)
    ])
    if (!commentsResult.error) setPostComments(commentsResult.data || [])
    else console.warn('Post comments could not be loaded:', commentsResult.error.message)
    if (!likesResult.error) setMyPostLikes(likesResult.data || [])
    else console.warn('Post likes could not be loaded:', likesResult.error.message)
  }
  const loadTeacherData = async () => {
    if (!supabase || !staff) return
    const [m, s] = await Promise.all([
      supabase.from('contact_messages').select('id,name,email,subject,message,class_level,status,created_at').order('created_at', { ascending: false }).limit(100),
      supabase.from('quiz_submissions').select('id,quiz_id,user_id,score,total_questions,auto_submitted,attempted_at').order('attempted_at', { ascending: false }).limit(100)
    ])
    if (!m.error) setMessages(m.data || [])
    if (!s.error) setSubmissions(s.data || [])
  }
  const loadStudentHistory = async () => {
    if (!supabase || !session?.user) return
    const { data, error } = await supabase.from('quiz_submissions').select('id,quiz_id,score,total_questions,auto_submitted,attempted_at').eq('user_id', session.user.id).order('attempted_at', { ascending: false }).limit(20)
    if (!error) setHistory(data || [])
  }

  const loadReviews = async () => {
    if (!supabase) return
    setReviewLoading(true)
    const { data, error } = await supabase
      .from('reviews')
      .select('id,display_name,class_level,rating,comment,created_at')
      .order('created_at', { ascending: false })
      .limit(40)
    if (error) console.warn('Reviews could not be loaded:', error.message)
    else setReviews(data || [])
    setReviewLoading(false)
  }
  const checkMyReview = () => {
    if (!session?.user) { setHasReviewed(false); return }
    setHasReviewed(window.localStorage.getItem('psb-reviewed-' + session.user.id) === '1')
  }

  useEffect(() => {
    const handlePopState = () => {
      setTab(tabFromPath(window.location.pathname))
      setMobile(false)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])
  useEffect(() => {
    const seo = seoByTab[tab]
    const setMeta = (attribute: 'name' | 'property', key: string, value: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
      if (!element) {
        element = document.createElement('meta')
        element.setAttribute(attribute, key)
        document.head.appendChild(element)
      }
      element.content = value
    }
    const privatePage = tab === 'account' || tab === 'admin' || Boolean(resourceShareCode || contentShareCode)
    const canonicalUrl = privatePage
      ? 'https://physicsbysurajbhardwaj.in/'
      : `https://physicsbysurajbhardwaj.in${tabPath[tab]}`
    document.title = seo.title
    setMeta('name', 'description', seo.description)
    setMeta('name', 'robots', privatePage ? 'noindex, nofollow' : 'index, follow, max-image-preview:large')
    setMeta('property', 'og:title', seo.title)
    setMeta('property', 'og:description', seo.description)
    setMeta('property', 'og:url', canonicalUrl)
    setMeta('name', 'twitter:title', seo.title)
    setMeta('name', 'twitter:description', seo.description)
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = canonicalUrl
  }, [tab, resourceShareCode, contentShareCode])
  useEffect(() => {
    void refreshAuth()
    void loadContent()
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') { setRecovering(true); changeTab('account') }
      if (s?.user) clearVerifiedPendingEmail(s.user)
      setSession(s)
      const allowed = ['teacher', 'admin'].includes(s?.user?.app_metadata?.role || '')
      setStaff(allowed)
      if (s?.user) window.setTimeout(() => { void loadContent() }, 0)
      else { setMessages([]); setSubmissions([]) }
    })
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => { if (staff) { void loadContent(); void loadTeacherData() } }, [staff])
  useEffect(() => {
    if (!activeMaterial) return
    const previousOverflow = document.body.style.overflow
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveMaterial(null)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [activeMaterial?.id])
  useEffect(() => { void loadPosts() }, [session?.user?.id, staff])
  useEffect(() => {
    if (tab !== 'posts') return
    const postId = new URLSearchParams(window.location.search).get('post')
    if (!postId) return
    const timer = window.setTimeout(() => document.getElementById('post-' + postId)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 220)
    return () => window.clearTimeout(timer)
  }, [tab, posts.length])
  useEffect(() => {
    if (!pendingVerificationEmail || !supabase) return
    const recheckOnReturn = () => {
      if (document.visibilityState === 'visible') void refreshAuth()
    }
    window.addEventListener('focus', recheckOnReturn)
    document.addEventListener('visibilitychange', recheckOnReturn)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('focus', recheckOnReturn)
      document.removeEventListener('visibilitychange', recheckOnReturn)
      document.body.style.overflow = previousOverflow
    }
  }, [pendingVerificationEmail])
  useEffect(() => { if (session?.user) void loadStudentHistory() }, [session?.user?.id])
  useEffect(() => {
    let cancelled = false
    setEmailUpdatesEnabled(false)
    if (!supabase || !session?.user?.id) return
    void supabase.from('email_notification_preferences')
      .select('enabled')
      .eq('user_id', session.user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.warn('Email preferences could not be loaded:', error.message)
        setEmailUpdatesEnabled(data?.enabled === true)
      })
    return () => { cancelled = true }
  }, [session?.user?.id])
  useEffect(() => {
    let cancelled = false
    const loadPushStatus = async () => {
      setPushEnabled(false)
      setPushStatusLoaded(false)
      setPushPromptVisible(false)
      if (!session?.user?.id) return
      if (!supabase || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        setPushStatusLoaded(true)
        return
      }
      try {
        const registration = await navigator.serviceWorker.getRegistration('/')
        const subscription = await registration?.pushManager.getSubscription()
        let enabled = false
        if (subscription) {
          const { data, error } = await supabase.functions.invoke('psb-push', {
            body: { action: 'status', endpoint: subscription.endpoint }
          })
          enabled = !error && data?.enabled === true
        }
        if (!cancelled) {
          setPushEnabled(enabled)
          setPushStatusLoaded(true)
          setPushPromptVisible(!enabled)
        }
      } catch {
        if (!cancelled) {
          setPushEnabled(false)
          setPushStatusLoaded(true)
          setPushPromptVisible(true)
        }
      }
    }
    void loadPushStatus()
    return () => { cancelled = true }
  }, [session?.user?.id])
  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 1650)
    return () => window.clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (resourceShareCode || contentShareCode) return
    try {
      if (window.sessionStorage.getItem('psb-new-year-2027-welcome') === 'seen') return
    } catch {
      // Storage may be unavailable; the welcome can still be shown once on this app mount.
    }
    const timer = window.setTimeout(() => {
      setShowNewYearGreeting(true)
      try { window.sessionStorage.setItem('psb-new-year-2027-welcome', 'seen') }
      catch { /* The greeting remains dismissible even when storage is unavailable. */ }
    }, 1750)
    return () => window.clearTimeout(timer)
  }, [resourceShareCode, contentShareCode])
  useEffect(() => {
    if (!resourceShareCode) return
    let cancelled = false
    setSharePageLoading(true)
    setSharePageError('')
    void (async () => {
      if (!supabase) {
        if (!cancelled) {
          setSharePageLoading(false)
          setSharePageError('The resource service is temporarily unavailable.')
        }
        return
      }
      const { data, error } = await supabase.rpc('resolve_resource_share_link', { p_code: resourceShareCode })
      if (cancelled) return
      if (error || !data) {
        setSharePageError('This resource link is invalid, expired, or no longer published.')
      } else {
        setSharedResource(data as Row)
      }
      setSharePageLoading(false)
    })()
    return () => { cancelled = true }
  }, [resourceShareCode])
  useEffect(() => {
    if (!contentShareCode) return
    let cancelled = false
    setSharePageLoading(true)
    setSharePageError('')
    void (async () => {
      if (!supabase) {
        if (!cancelled) {
          setSharePageLoading(false)
          setSharePageError('The learning material service is temporarily unavailable.')
        }
        return
      }
      const { data, error } = await supabase.rpc('resolve_content_share_link', { p_code: contentShareCode })
      if (cancelled) return
      if (error || !data) {
        setSharePageError('This learning link is invalid, expired, or the material is no longer published.')
      } else {
        setSharedResource(data as Row)
      }
      setSharePageLoading(false)
    })()
    return () => { cancelled = true }
  }, [contentShareCode])
  useEffect(() => {
    return () => {
      if (shareFileUrl.startsWith('blob:')) URL.revokeObjectURL(shareFileUrl)
    }
  }, [shareFileUrl])
  useEffect(() => {
    void loadReviews()
    if (!supabase) return
    const channel = supabase
      .channel('public-reviews-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reviews' }, payload => {
        const incoming = payload.new as Row
        if (!incoming?.id) return
        setReviews(current => {
          const next = [incoming, ...current.filter(item => item.id !== incoming.id)]
          return next.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 40)
        })
      })
      .subscribe()
    return () => { void supabase.removeChannel(channel) }
  }, [])
  useEffect(() => {
    if (session?.user) void checkMyReview()
    else setHasReviewed(false)
  }, [session?.user?.id])
  const count = useMemo(() => Object.values(rows).reduce((n, list) => n + list.filter(item => item.is_published).length, 0), [rows])
  useEffect(() => {
    if (tab !== 'quizzes') return
    const timer = window.setInterval(() => setQuizClock(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [tab])

  const signIn = async (e: FormEvent) => {
    e.preventDefault()
    if (authRequestInFlight.current) return
    if (!supabase) return notify('Backend configuration is missing. Contact the site administrator.')
    authRequestInFlight.current = true
    setBusy(true); setNotice('')
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) { notify(authErrorMessage(error)); return }
      await refreshAuth()
      await loadContent()
      notify('You are signed in.')
      changeTab(window.location.pathname.toLowerCase().endsWith('/admin.html') ? 'admin' : 'home')
    } catch (error) {
      notify(authErrorMessage(error))
    } finally {
      authRequestInFlight.current = false
      setBusy(false)
    }
  }
  const signInWithGoogle = async () => {
    if (authRequestInFlight.current) return
    if (!supabase) return notify('Backend configuration is missing. Contact the site administrator.')
    authRequestInFlight.current = true
    setBusy(true); setNotice('')
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'https://physicsbysurajbhardwaj.in/',
          queryParams: { prompt: 'select_account' }
        }
      })
      if (error) throw error
      // Supabase redirects to Google. The existing auth listener restores the
      // real session after Google returns to this site.
    } catch (error) {
      authRequestInFlight.current = false
      setBusy(false)
      notify(authErrorMessage(error))
    }
  }
  const signUp = async (e: FormEvent) => {
    e.preventDefault()
    if (!acceptedTerms) return notify('Please accept the Terms & Conditions and Privacy Policy before creating an account.')
    if (authRequestInFlight.current) return
    if (!supabase) return notify('Backend configuration is missing. Contact the site administrator.')
    authRequestInFlight.current = true
    setBusy(true); setNotice('')
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: 'https://physicsbysurajbhardwaj.in/',
          data: {
            full_name: name.trim(),
            class_level: Number(studentClass),
            terms_accepted: true,
            terms_version: '2026-11-24',
            terms_accepted_at: new Date().toISOString(),
            push_notifications_opt_in: pushUpdatesConsent
          }
        }
      })
      if (error) { notify(authErrorMessage(error)); return }
      if (data.user && data.session) {
        await supabase.from('profiles').upsert({ id: data.user.id, full_name: name.trim(), class_level: Number(studentClass) }, { onConflict: 'id' })
      }
      if (data.user?.email_confirmed_at) {
        clearVerifiedPendingEmail(data.user)
        notify('Your email is already verified. You can continue to your account.')
      } else {
        const destinationEmail = email.trim()
        try { window.localStorage.setItem('psb-pending-verification-email', destinationEmail) }
        catch { /* Keep the blocking modal for the current page even without storage. */ }
        setPendingVerificationEmail(destinationEmail)
        setNotice('')
      }
    } catch (error) {
      notify(authErrorMessage(error))
    } finally {
      authRequestInFlight.current = false
      setBusy(false)
    }
  }
  const returnToSignup = () => {
    try { window.localStorage.removeItem('psb-pending-verification-email') }
    catch { /* Storage may be unavailable in private browsing. */ }
    setPendingVerificationEmail('')
    setVerificationCheckBusy(false)
    setAuthMode('signup')
    setNotice('Correct your email address below, then create your account again.')
  }

  const checkEmailVerification = async () => {
    if (!supabase || !pendingVerificationEmail || verificationCheckBusy) return
    setVerificationCheckBusy(true)
    try {
      const { data, error } = await supabase.auth.getUser()
      let verifiedUser = !error ? data.user : null
      if (
        (!verifiedUser?.email_confirmed_at ||
          String(verifiedUser.email || '').toLowerCase() !== pendingVerificationEmail.toLowerCase()) &&
        password
      ) {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: pendingVerificationEmail,
          password
        })
        if (!signInError) verifiedUser = signInData.user
        else if (signInError.code === 'email_not_confirmed') {
          notify('Email abhi verify nahi hua hai. Inbox mein confirmation link open karo.')
          return
        } else if (signInError.code === 'invalid_credentials') {
          notify('Verification check nahi ho paaya. Confirmation link isi browser mein open karke phir check karo.')
          return
        } else {
          notify(authErrorMessage(signInError))
          return
        }
      }
      if (
        verifiedUser?.email_confirmed_at &&
        String(verifiedUser.email || '').toLowerCase() === pendingVerificationEmail.toLowerCase()
      ) {
        clearVerifiedPendingEmail(verifiedUser)
        await refreshAuth()
        await loadContent()
        notify('Email verified successfully. Welcome to Physics by Suraj Bhardwaj!')
        changeTab('home')
      } else {
        notify('Verification abhi detect nahi hui. Email link open karne ke baad yahan dobara check karo.')
      }
    } catch (error) {
      notify(authErrorMessage(error))
    } finally {
      setVerificationCheckBusy(false)
    }
  }

  const updateRecoveryPassword = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase || newPassword.length < 8) return notify('Use a password with at least 8 characters.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setBusy(false)
    if (error) notify(error.message)
    else { setRecovering(false); setNewPassword(''); notify('Password updated successfully. You can now sign in with your new password.') }
  }
  const resetPassword = async () => {
    if (authRequestInFlight.current) return
    if (!supabase || !email.trim()) return notify('Enter your email address first.')
    authRequestInFlight.current = true
    setBusy(true)
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: 'https://physicsbysurajbhardwaj.in/' })
      notify(error ? authErrorMessage(error) : 'Password reset email sent to ' + email.trim() + '.')
    } catch (error) {
      notify(authErrorMessage(error))
    } finally {
      authRequestInFlight.current = false
      setBusy(false)
    }
  }
  const saveProfile = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase || !session?.user) return
    setBusy(true)
    const { error } = await supabase.from('profiles')
      .update({ phone: profile.phone.trim() || null })
      .eq('id', session.user.id)
    setBusy(false)
    notify(error ? error.message : 'Your contact number has been saved.')
  }
  const claimTeacher = async () => {
    if (!supabase) return
    setBusy(true); setNotice('')
    const { error } = await supabase.rpc('claim_teacher_access')
    if (error) notify(error.message)
    else {
      await supabase.auth.refreshSession()
      await refreshAuth()
      setStaff(true); await loadTeacherData(); changeTab('admin')
      notify('Teacher access activated securely.')
    }
    setBusy(false)
  }
  const signOut = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    setStaff(false); setSession(null); changeTab('home')
    notify(error ? error.message : 'You have signed out.')
  }

  const enablePhoneNotifications = async () => {
    if (!supabase || !session?.user) return notify('Please sign in before enabling phone notifications.')
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      return notify('This browser does not support website push notifications. Please use Chrome on Android.')
    }
    setPushBusy(true)
    try {
      let permission = Notification.permission
      if (permission === 'default') permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        notify(permission === 'denied'
          ? 'Notifications are blocked for this website. Allow them in Chrome site settings, then try again.'
          : 'Notification permission was not granted.')
        return
      }

      const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
      await navigator.serviceWorker.ready
      let subscription = await registration.pushManager.getSubscription()
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToUint8Array(VAPID_PUBLIC_KEY)
        })
      }

      const { data, error } = await supabase.functions.invoke('psb-push', {
        body: { action: 'subscribe', subscription: subscription.toJSON() }
      })
      if (error || data?.enabled !== true) {
        throw new Error(error?.message || 'Could not save this phone for notifications.')
      }
      setPushEnabled(true)
      setPushPromptVisible(false)
      notify('Phone notifications are enabled. New published posts and study uploads will reach this device.')
    } catch (error) {
      notify((error as Error)?.message || 'Could not enable phone notifications. Please try again.')
    } finally {
      setPushBusy(false)
    }
  }

  const disablePhoneNotifications = async () => {
    if (!supabase) return
    setPushBusy(true)
    try {
      const registration = await navigator.serviceWorker.getRegistration('/')
      const subscription = await registration?.pushManager.getSubscription()
      if (!subscription) {
        setPushEnabled(false)
        notify('Phone notifications are already turned off on this device.')
        return
      }

      const { error } = await supabase.functions.invoke('psb-push', {
        body: { action: 'unsubscribe', endpoint: subscription.endpoint }
      })
      if (error) throw new Error(error.message)
      await subscription.unsubscribe()
      setPushEnabled(false)
      notify('Phone notifications have been turned off on this device.')
    } catch (error) {
      notify((error as Error)?.message || 'Could not turn off phone notifications.')
    } finally {
      setPushBusy(false)
    }
  }

  const startQuiz = async (quiz: Row) => {
    if (!session?.user) { notify('Please sign in before starting a quiz or test.'); changeTab('account'); return }
    if (!supabase) return
    setBusy(true); setQuizResult(null)
    // The server first resumes an existing attempt (even if new starts have since closed),
    // or creates a fresh timed attempt only while the scheduled window is open.
    const { data: attempt, error: attemptError } = await supabase.rpc('start_quiz_attempt', { p_quiz_id: quiz.id })
    if (attemptError || !attempt?.attempt_id) { setBusy(false); return notify(attemptError?.message || 'Could not start this assessment.') }

    const { data: questions, error: questionError } = await supabase.from('quiz_questions')
      .select('id,prompt,options,sort_order')
      .eq('quiz_id', quiz.id)
      .order('sort_order', { ascending: true })
    setBusy(false)
    if (questionError) return notify(questionError.message)
    if (!questions?.length) return notify('This assessment is not ready yet. Please ask Suraj Sir to add questions.')

    const restoredAnswers: Record<string, number> = {}
    if (Array.isArray(attempt.answers)) {
      for (const answer of attempt.answers) {
        if (answer?.question_id && Number.isInteger(Number(answer.selected_option))) {
          restoredAnswers[answer.question_id] = Number(answer.selected_option)
        }
      }
    }
    answersRef.current = restoredAnswers
    setAnswers(restoredAnswers)
    saveAnswersChainRef.current = Promise.resolve()
    quizSubmittingRef.current = false
    setQuizAttempt(attempt)
    setQuizTimeLeft(Math.max(0, Math.ceil((new Date(attempt.deadline_at).getTime() - Date.now()) / 1000)))
    setActiveQuiz(quiz)
    setQuizQuestions(questions)
    changeTab('quizzes')
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (attempt.resumed) notify('Your previous attempt has been resumed. The timer continued while you were away.')
  }
  const updateQuizAnswer = (questionId: string, selectedOption: number) => {
    if (!supabase || !quizAttempt) return
    const nextAnswers = { ...answersRef.current, [questionId]: selectedOption }
    answersRef.current = nextAnswers
    setAnswers(nextAnswers)
    const payload = Object.entries(nextAnswers).map(([id, option]) => ({ question_id: id, selected_option: option }))
    const attemptId = quizAttempt.attempt_id
    saveAnswersChainRef.current = saveAnswersChainRef.current
      .catch(() => undefined)
      .then(async () => {
        const { error } = await supabase.rpc('save_quiz_attempt_answers', { p_attempt_id: attemptId, p_answers: payload })
        if (error) console.warn('Quiz answer autosave failed:', error.message)
      })
  }
  const submitQuiz = async (e?: FormEvent, automatic = false) => {
    e?.preventDefault()
    if (!supabase || !activeQuiz || !quizAttempt || quizSubmittingRef.current) return
    const currentAnswers = answersRef.current
    if (!automatic && Object.keys(currentAnswers).length !== quizQuestions.length) {
      return notify('Please answer every question before submitting. Unanswered questions are scored as zero when time expires.')
    }
    quizSubmittingRef.current = true
    setBusy(true)
    await saveAnswersChainRef.current.catch(() => undefined)
    const payload = Object.entries(answersRef.current).map(([id, option]) => ({ question_id: id, selected_option: option }))
    const { data, error } = await supabase.rpc('submit_quiz_attempt', {
      p_attempt_id: quizAttempt.attempt_id,
      p_answers: payload
    })
    setBusy(false)
    quizSubmittingRef.current = false
    if (error) {
      notify((automatic ? 'Automatic submission is being retried. ' : '') + error.message)
      if (automatic) window.setTimeout(() => { void submitQuiz(undefined, true) }, 4000)
      return
    }
    setQuizResult(data)
    setActiveQuiz(null)
    setQuizAttempt(null)
    setQuizQuestions([])
    setQuizTimeLeft(0)
    await loadStudentHistory()
    notify(data?.auto_submitted ? 'Time is over. Your test was automatically submitted.' : 'Assessment submitted. Your score is ready.')
  }
  useEffect(() => {
    if (!activeQuiz || !quizAttempt?.deadline_at) return
    let submitting = false
    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((new Date(quizAttempt.deadline_at).getTime() - Date.now()) / 1000))
      setQuizTimeLeft(remaining)
      if (remaining <= 0 && !submitting) {
        submitting = true
        void submitQuiz(undefined, true)
      }
    }
    updateTimer()
    const timer = window.setInterval(updateTimer, 250)
    return () => window.clearInterval(timer)
  }, [activeQuiz?.id, quizAttempt?.attempt_id])
  const leaveQuiz = async () => {
    await saveAnswersChainRef.current.catch(() => undefined)
    setActiveQuiz(null)
    setQuizQuestions([])
    setQuizResult(null)
    setQuizTimeLeft(0)
    answersRef.current = {}
    setAnswers({})
    notify('Your attempt remains saved and the timer keeps running. Reopen the same quiz to resume it.')
  }

  const openContent = async (item: Row, key: ContentKey) => {
    setActiveMaterial({ ...item, _key: key })
    setMaterialUrl('')
    setMaterialError('')
    setMaterialLoading(false)
    const external = key === 'videos' ? item.video_url : item.external_url
    if (key === 'videos' && external) {
      setMaterialUrl(external)
      return
    }
    if (item.file_path) {
      if (!supabase) return setMaterialError('The learning material service is unavailable.')
      setMaterialLoading(true)
      const { data, error } = await supabase.storage.from('study-materials').createSignedUrl(item.file_path, 3600)
      setMaterialLoading(false)
      if (error || !data?.signedUrl) return setMaterialError(error?.message || 'Could not prepare this material for viewing.')
      setMaterialUrl(data.signedUrl)
      return
    }
    if (external) {
      setMaterialUrl(external)
      return
    }
    if (!item.content) setMaterialError('This item does not have a viewable file or link yet.')
  }
  const shareContent = async (item: Row, key: ContentKey) => {
    if (!supabase || key === 'quizzes') return notify('This item cannot be shared right now.')
    setBusy(true)
    const { data, error } = await supabase.rpc('create_content_share_link', {
      p_content_type: key,
      p_content_id: item.id
    })
    setBusy(false)
    if (error || !data) return notify(error?.message || 'Could not create a share link.')
    const url = new URL('/s/' + data, window.location.origin).toString()
    const shareText = item.title + ' · Physics by Suraj Bhardwaj'
    if (navigator.share) {
      try {
        await navigator.share({ title: item.title, text: shareText, url })
        notify('Share link ready.')
        return
      } catch (shareError) {
        if ((shareError as Error)?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      notify('Short PSB link copied. You can share it on WhatsApp.')
    } catch {
      notify('Share this PSB link: ' + url)
    }
  }
  const openSharedResource = async () => {
    if (!sharedResource) return
    const kind = sharedResource.content_type || 'resources'
    setShareFileUrl('')
    setShareVideoUrl('')
    setShareExternalUrl('')
    setShareFileType('')
    setShareFileName('')
    if (kind === 'videos' && sharedResource.video_url) {
      setShareVideoUrl(sharedResource.video_url)
      return
    }
    if (sharedResource.file_path) {
      if (!supabase) {
        setSharePageError('The learning material service is unavailable.')
        return
      }
      setShareFileLoading(true)
      setSharePageError('')
      try {
        const { data, error } = await supabase.storage
          .from('study-materials')
          .createSignedUrl(sharedResource.file_path, 3600)
        if (error || !data?.signedUrl) throw new Error(error?.message || 'Could not prepare the file for viewing.')
        const extension = sharedResource.file_path.match(/\.[a-z0-9]{2,6}$/i)?.[0] || ''
        const safeTitle = String(sharedResource.title || 'PSB-material')
          .replace(/[^a-z0-9_-]+/gi, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 64) || 'PSB-material'
        setShareFileName(safeTitle + extension)
        setShareFileType(extension.toLowerCase())
        setShareFileUrl(data.signedUrl)
      } catch (error) {
        setSharePageError((error as Error)?.message || 'Could not open the shared material.')
      } finally {
        setShareFileLoading(false)
      }
      return
    }
    if (sharedResource.external_url) {
      setShareExternalUrl(sharedResource.external_url)
    }
  }
  useEffect(() => {
    if (sharedResource) void openSharedResource()
  }, [sharedResource])
  const saveContent = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return notify('The learning material service is unavailable. Please refresh the page and try again.')
    if (!session?.user) return notify('Please sign in with the approved teacher account before uploading.')
    if (!staff) return notify('Teacher permission is required. Sign in with the approved teacher account.')

    const draft = { ...form }
    const selectedFile = file
    if (!draft.title.trim()) return notify('Please enter a title.')

    if (selectedFile && !['note', 'resource'].includes(draft.type)) {
      return notify('Files can only be attached to study notes and resources.')
    }
    const uploadMimeType = selectedFile ? getUploadMimeType(selectedFile) : ''
    if (selectedFile && !uploadMimeType) {
      return notify('Unsupported file type. Choose PDF, DOC, DOCX, PPT, PPTX, JPG or PNG.')
    }
    if (selectedFile && selectedFile.size > 50 * 1024 * 1024) {
      return notify('File size must be 50 MB or less.')
    }
    if (draft.type === 'video' && !draft.url.trim()) {
      return notify('Add a video link before publishing a lesson.')
    }
    if (draft.type === 'resource' && !selectedFile && !draft.url.trim()) {
      return notify('Upload a file or add an external resource link.')
    }
    if (draft.type === 'note' && !selectedFile && !draft.url.trim() && !draft.description.trim()) {
      return notify('Add note content, a file or an external link.')
    }
    if (draft.type === 'quiz' && (!draft.duration || Number(draft.duration) < 1 || Number(draft.duration) > 240)) {
      return notify('Set a test duration between 1 and 240 minutes.')
    }

    let availableFrom: string | null = null
    let availableUntil: string | null = null
    if (draft.type === 'quiz') {
      try {
        availableFrom = draft.available_from ? new Date(draft.available_from).toISOString() : null
        availableUntil = draft.available_until ? new Date(draft.available_until).toISOString() : null
      } catch {
        return notify('Enter a valid opening and closing date for this quiz.')
      }
      if (availableFrom && availableUntil && new Date(availableUntil) <= new Date(availableFrom)) {
        return notify('The closing time must be after the opening time.')
      }
      if (availableUntil && new Date(availableUntil).getTime() <= Date.now()) {
        return notify('The closing time must be in the future.')
      }
    }

    setBusy(true)
    setNotice('')
    let uploadedPath: string | null = null
    let recordSaved = false
    try {
      if (selectedFile) {
        const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-')
        uploadedPath = 'teacher/' + session.user.id + '/' + crypto.randomUUID() + '-' + safeName
        const { error: uploadError } = await supabase.storage
          .from('study-materials')
          .upload(uploadedPath, selectedFile, {
            upsert: false,
            contentType: uploadMimeType,
            cacheControl: '3600'
          })
        if (uploadError) throw uploadError
      }

      const shared = {
        title: draft.title.trim(),
        description: draft.description.trim(),
        subject: draft.subject.trim() || 'Physics'
      }
      let result: any
      if (draft.type === 'quiz') {
        result = await supabase.from('quizzes').insert({
          ...shared,
          grade_label: draft.grade_label,
          topic: draft.topic.trim(),
          duration_minutes: Number(draft.duration),
          assessment_type: draft.assessment_type,
          available_from: availableFrom,
          available_until: availableUntil,
          is_published: false
        }).select('id').single()
      } else if (draft.type === 'video') {
        result = await supabase.from('video_lessons').insert({
          ...shared,
          grade_label: draft.grade_label,
          topic: draft.topic.trim(),
          video_url: draft.url.trim(),
          is_published: true
        }).select('id').single()
      } else if (draft.type === 'resource') {
        result = await supabase.from('resources').insert({
          ...shared,
          class_level: Number(draft.grade_label.replace(/[^0-9]/g, '')) || 12,
          resource_type: selectedFile ? selectedFile.name.split('.').pop()?.toUpperCase() || 'File' : 'External link',
          file_path: uploadedPath,
          external_url: draft.url.trim() || null,
          uploaded_by: session.user.id,
          is_published: true
        }).select('id').single()
      } else {
        result = await supabase.from('notes').insert({
          ...shared,
          grade_label: draft.grade_label,
          topic: draft.topic.trim(),
          content: draft.description.trim(),
          file_path: uploadedPath,
          external_url: draft.url.trim() || null,
          created_by: session.user.id,
          is_published: true
        }).select('id').single()
      }

      if (result?.error) throw result.error
      recordSaved = true

      if (draft.type === 'quiz') {
        setSelectedQuizId(result.data.id)
        setForm(emptyForm)
        setFile(null)
        if (fileInputRef.current) fileInputRef.current.value = ''
        try { await loadContent() } catch (refreshError) { console.warn('Content list refresh failed:', refreshError) }
        notify('Quiz draft created. Add questions below, then publish it.')
        return
      }

      const notificationType = draft.type === 'video' ? 'video' : draft.type === 'resource' ? 'resource' : 'note'
      const materialId = result.data?.id
      setForm(emptyForm)
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      try { await loadContent() } catch (refreshError) { console.warn('Content list refresh failed:', refreshError) }
      const delivery = materialId ? await dispatchEmailUpdate(notificationType, materialId) : null
      if (delivery) notify(`Published successfully. Email update sent to ${delivery.sent || 0} opted-in students.`)
      else notify('Published successfully. Email updates are not sent yet; check the Resend setup in Supabase.')
    } catch (error) {
      console.error('PSB content upload/publish failed:', error)
      if (uploadedPath && !recordSaved) {
        try {
          const { error: cleanupError } = await supabase.storage.from('study-materials').remove([uploadedPath])
          if (cleanupError) console.warn('Could not remove the incomplete upload:', cleanupError.message)
        } catch (cleanupError) {
          console.warn('Could not remove the incomplete upload:', cleanupError)
        }
      }
      notify(uploadFailureMessage(error))
    } finally {
      setBusy(false)
    }
  }
  const addQuestion = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase || !staff || !selectedQuizId) return notify('Create a quiz draft first.')
    const options = questionForm.options.map(x => x.trim())
    if (!questionForm.prompt.trim() || options.some(x => !x)) return notify('Enter a question and all four options.')
    setBusy(true)
    const { data, error } = await supabase.from('quiz_questions').insert({ quiz_id: selectedQuizId, prompt: questionForm.prompt.trim(), options, sort_order: Date.now() }).select('id').single()
    if (error) { setBusy(false); return notify(error.message) }
    const { error: answerError } = await supabase.from('quiz_question_answers').insert({ question_id: data.id, correct_option: questionForm.correct, explanation: questionForm.explanation.trim() })
    if (answerError) {
      await supabase.from('quiz_questions').delete().eq('id', data.id)
      setBusy(false); return notify(answerError.message)
    }
    setQuestionForm({ prompt: '', options: ['', '', '', ''], correct: 0, explanation: '' })
    setBusy(false)
    notify('Question added securely. Correct answers are not exposed to students.')
  }
  const publishQuiz = async () => {
    if (!supabase || !staff || !selectedQuizId) return
    setBusy(true)
    const { count: total, error: countError } = await supabase.from('quiz_questions').select('id', { count: 'exact', head: true }).eq('quiz_id', selectedQuizId)
    if (countError || !total) { setBusy(false); return notify(countError?.message || 'Add at least one question before publishing.') }
    if (total > 100) { setBusy(false); return notify('A quiz or test can contain up to 100 questions.') }
    const { error } = await supabase.from('quizzes').update({ is_published: true }).eq('id', selectedQuizId)
    setBusy(false)
    if (error) notify(error.message)
    else {
      const delivery = await dispatchEmailUpdate('quiz', selectedQuizId)
      setSelectedQuizId('')
      await loadContent()
      notify(delivery
        ? `Quiz published. Email update sent to ${delivery.sent || 0} opted-in students.`
        : 'Quiz published. Email updates are not sent yet; check the Resend setup in Supabase.')
    }
  }
  const updateContent = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase || !staff || !editing) return
    setBusy(true)
    const table = editing.table as string
    const updates: Row = {
      title: editing.title,
      description: editing.description,
      is_published: editing.is_published
    }
    if (table === 'quizzes') {
      const availableFrom = editing.available_from ? new Date(editing.available_from).toISOString() : null
      const availableUntil = editing.available_until ? new Date(editing.available_until).toISOString() : null
      if (!editing.duration_minutes || Number(editing.duration_minutes) < 1 || Number(editing.duration_minutes) > 240) {
        setBusy(false); return notify('Set a test duration between 1 and 240 minutes.')
      }
      if (availableFrom && availableUntil && new Date(availableUntil) <= new Date(availableFrom)) {
        setBusy(false); return notify('The closing time must be after the opening time.')
      }
      updates.duration_minutes = Number(editing.duration_minutes)
      updates.assessment_type = editing.assessment_type || 'quiz'
      updates.available_from = availableFrom
      updates.available_until = availableUntil
    }
    const { error } = await supabase.from(table).update(updates).eq('id', editing.id)
    setBusy(false)
    if (error) notify(error.message)
    else {
      const wasPublished = Object.values(rows).flat().find((item: Row) => item.id === editing.id)?.is_published === true
      const notificationType = table === 'video_lessons' ? 'video' : table === 'resources' ? 'resource' : table === 'quizzes' ? 'quiz' : 'note'
      const shouldNotify = !wasPublished && editing.is_published === true
      const delivery = shouldNotify ? await dispatchEmailUpdate(notificationType, editing.id) : null
      setEditing(null)
      await loadContent()
      notify(shouldNotify
        ? delivery
          ? `Content published. Email update sent to ${delivery.sent || 0} opted-in students.`
          : 'Content published. Email updates are not sent yet; check the Resend setup in Supabase.'
        : 'Content updated.')
    }
  }
  const removeContent = async (table: string, id: string) => {
    if (!supabase || !staff || !window.confirm('Delete this item permanently?')) return
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) notify(error.message)
    else { await loadContent(); notify('Item deleted.') }
  }
  const togglePublished = async (table: string, item: Row) => {
    if (!supabase || !staff) return
    const { error } = await supabase.from(table).update({ is_published: !item.is_published }).eq('id', item.id)
    if (error) notify(error.message)
    else {
      const type = table === 'video_lessons' ? 'video' : table === 'resources' ? 'resource' : table === 'quizzes' ? 'quiz' : 'note'
      const delivery = !item.is_published ? await dispatchEmailUpdate(type, item.id) : null
      await loadContent()
      notify(item.is_published
        ? 'Item moved to draft.'
        : delivery
          ? `Item published. Email update sent to ${delivery.sent || 0} opted-in students.`
          : 'Item published. Email updates are not sent yet; check the Resend setup in Supabase.')
    }
  }
  const setMessageStatus = async (message: Row, status: string) => {
    if (!supabase || !staff) return
    const { error } = await supabase.from('contact_messages').update({ status }).eq('id', message.id)
    if (error) notify(error.message)
    else { await loadTeacherData(); notify('Message status updated.') }
  }
  const savePost = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase || !staff || !session?.user) return notify('Teacher permission is required to publish a post.')
    const body = postDraft.body.trim()
    if (body.length < 2 || body.length > 5000) return notify('Write a post between 2 and 5,000 characters.')
    const imageUrl = postDraft.image_url.trim()
    if (imageUrl) {
      try {
        const parsed = new URL(imageUrl)
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Invalid protocol')
      } catch {
        return notify('Enter a valid image URL starting with https:// or http://.')
      }
    }
    setBusy(true)
    const wasPublished = editingPostId
      ? posts.find(post => post.id === editingPostId)?.is_published === true
      : false
    const values = { body, image_url: imageUrl || null, is_published: postDraft.is_published, updated_at: new Date().toISOString() }
    const result = editingPostId
      ? await supabase.from('posts').update(values).eq('id', editingPostId).select('id').single()
      : await supabase.from('posts').insert({ ...values, created_by: session.user.id }).select('id').single()
    setBusy(false)
    if (result.error) return notify(result.error.message)
    const postId = result.data?.id || editingPostId
    const shouldNotify = postDraft.is_published && (!editingPostId || !wasPublished)
    const delivery = shouldNotify && postId ? await dispatchEmailUpdate('post', postId) : null
    setPostDraft({ body: '', image_url: '', is_published: true })
    setEditingPostId('')
    await loadPosts()
    notify(shouldNotify
      ? delivery
        ? `Post published. Email update sent to ${delivery.sent || 0} opted-in students.`
        : 'Post published. Email updates are not sent yet; check the Resend setup in Supabase.'
      : editingPostId ? 'Post updated successfully.' : 'Post saved as a draft.')
  }
  const editPost = (post: Row) => {
    setEditingPostId(post.id)
    setPostDraft({ body: post.body || '', image_url: post.image_url || '', is_published: !!post.is_published })
    document.getElementById('post-admin-composer')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const togglePostPublished = async (post: Row) => {
    if (!supabase || !staff) return
    const { error } = await supabase.from('posts').update({ is_published: !post.is_published, updated_at: new Date().toISOString() }).eq('id', post.id)
    if (error) return notify(error.message)
    const delivery = !post.is_published ? await dispatchEmailUpdate('post', post.id) : null
    await loadPosts()
    notify(post.is_published
      ? 'Post moved to drafts.'
      : delivery
        ? `Post published. Email update sent to ${delivery.sent || 0} opted-in students.`
        : 'Post published. Email updates are not sent yet; check the Resend setup in Supabase.')
  }
  const deletePost = async (post: Row) => {
    if (!supabase || !staff || !window.confirm('Delete this post and its comments permanently?')) return
    const { error } = await supabase.from('posts').delete().eq('id', post.id)
    if (error) return notify(error.message)
    await loadPosts()
    notify('Post deleted.')
  }
  const togglePostLike = async (post: Row) => {
    if (!session?.user) {
      notify('Please sign in before liking a post.')
      changeTab('account')
      return
    }
    if (!supabase) return
    const alreadyLiked = myPostLikes.some(like => like.post_id === post.id)
    const result = alreadyLiked
      ? await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', session.user.id)
      : await supabase.from('post_likes').insert({ post_id: post.id, user_id: session.user.id })
    if (result.error) return notify(result.error.message)
    await loadPosts()
  }
  const submitPostComment = async (e: FormEvent, post: Row) => {
    e.preventDefault()
    if (!session?.user) {
      notify('Please sign in before commenting.')
      changeTab('account')
      return
    }
    if (!supabase) return
    const body = (commentDrafts[post.id] || '').trim()
    if (!body || body.length > 2000) return notify('Write a comment between 1 and 2,000 characters.')
    const { error } = await supabase.from('post_comments').insert({
      post_id: post.id,
      user_id: session.user.id,
      author_name: profile.full_name.trim() || 'Student',
      body
    })
    if (error) return notify(error.message)
    setCommentDrafts(current => ({ ...current, [post.id]: '' }))
    await loadPosts()
  }
  const deletePostComment = async (comment: Row) => {
    if (!supabase || (!staff && comment.user_id !== session?.user?.id)) return
    const { error } = await supabase.from('post_comments').delete().eq('id', comment.id)
    if (error) return notify(error.message)
    await loadPosts()
  }
  const sharePost = async (post: Row) => {
    const url = new URL('/posts', window.location.origin)
    url.searchParams.set('post', post.id)
    const shareUrl = url.toString()
    const shareText = (String(post.body || '').trim().slice(0, 120) || 'A post from Suraj Bhardwaj') + ' · Physics by Suraj Bhardwaj'
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Physics by Suraj Bhardwaj', text: shareText, url: shareUrl })
        return
      } catch (shareError) {
        if ((shareError as Error)?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      notify('Post link copied. Share it with your friends.')
    } catch {
      notify('Share this post link: ' + shareUrl)
    }
  }
  const sendContact = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return notify('Backend configuration is missing.')
    setBusy(true)
    const { error } = await supabase.from('contact_messages').insert({
      name: contact.name.trim(), email: contact.email.trim(), subject: contact.subject.trim(), message: contact.message.trim(),
      class_level: contact.class_level ? Number(contact.class_level) : null
    })
    setBusy(false)
    notify(error ? error.message : 'Your message has been sent to the teaching team.')
    if (!error) setContact({ name: '', email: '', subject: '', message: '', class_level: '' })
  }
  const submitReview = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) return notify('Backend configuration is missing.')
    if (!session?.user) { notify('Please sign in before submitting a review.'); changeTab('account'); return }
    if (reviewDraft.comment.trim().length < 8) return notify('Please write at least 8 characters.')
    setBusy(true)
    const { error } = await supabase.from('reviews').insert({
      rating: Number(reviewDraft.rating),
      comment: reviewDraft.comment.trim()
    })
    setBusy(false)
    if (error) {
      if (error.code === '23505') {
        setHasReviewed(true)
        window.localStorage.setItem('psb-reviewed-' + session.user.id, '1')
        notify('Only one review is allowed per student account. Your earlier review is already on record.')
      } else notify(error.message)
    } else {
      setHasReviewed(true)
      window.localStorage.setItem('psb-reviewed-' + session.user.id, '1')
      setReviewDraft({ rating: 5, comment: '' })
      await loadReviews()
      notify('Thank you. Your verified review is now live.')
    }
  }
  const contentRows = (Object.keys(tableFor) as ContentKey[]).flatMap(key => rows[key].map(item => ({ ...item, _key: key, _table: tableFor[key] })))
  const visiblePosts = posts.filter(post => post.is_published || staff)
  const publishedCount = (key: ContentKey) => rows[key].filter(item => item.is_published).length

  const cards = (items: Row[], key: ContentKey) => {
    const visibleItems = items.filter(item => item.is_published)
    return visibleItems.length
      ? <div className="grid">{visibleItems.map(item => {
        const scheduled = key === 'quizzes' && item.available_from && new Date(item.available_from).getTime() > quizClock
        const closed = key === 'quizzes' && item.available_until && new Date(item.available_until).getTime() <= quizClock
        const assessmentLabel = item.assessment_type === 'test' ? 'Timed test' : 'Practice quiz'
        return <article className="content-card" key={item.id}>
          <div className="card-icon">{key === 'videos' ? <Video/> : key === 'quizzes' ? <ClipboardList/> : key === 'resources' ? <FileText/> : <BookOpen/>}</div>
          <div className="card-meta">{item.grade_label || (item.class_level ? 'Class ' + item.class_level : 'Physics')} · {item.subject || 'Physics'}{key === 'quizzes' ? ' · ' + assessmentLabel.toUpperCase() : ''}</div>
          <h3>{item.title}</h3><p>{item.description || item.topic || 'Learning material from Suraj Bhardwaj.'}</p>
          {scheduled && <p className="quiz-schedule-note"><Clock3 size={14}/> Opens {new Date(item.available_from).toLocaleString()}</p>}
          {closed && <p className="quiz-schedule-note is-closed">New attempts are closed. Students with an active attempt can still resume.</p>}
          <div className="content-card-actions">
            {key === 'quizzes'
              ? <button className="text-link" onClick={() => startQuiz(item)} disabled={busy || !!scheduled}><Play size={15}/> {scheduled ? 'Not open yet' : closed ? 'Resume active attempt' : item.assessment_type === 'test' ? 'Start test' : 'Start quiz'} <ArrowUpRight size={15}/></button>
              : <button className="text-link" onClick={() => void openContent(item, key)}>{key === 'videos' ? 'Watch lesson' : 'View material'} <ArrowUpRight size={15}/></button>}
            {key !== 'quizzes' && <button className="text-link resource-share-link" onClick={() => void shareContent(item, key)} disabled={busy}><Share2 size={14}/> Share</button>}
          </div>
          {key === 'quizzes' && item.duration_minutes && <span className="tiny-meta"><Clock3 size={12}/> {item.duration_minutes} min</span>}
        </article>
      })}</div>
      : <div className="empty"><div className="empty-symbol"><BookOpen/></div><h3>New learning material is on its way</h3><p>Suraj Sir will publish verified notes, lessons and resources here. Please check back soon.</p></div>
  }

  if (resourceShareCode || contentShareCode) {
    const sharedKind = sharedResource?.content_type || 'resources'
    const isPdf = shareFileType === '.pdf' || shareFileName.toLowerCase().endsWith('.pdf')
    const isImage = /\.(png|jpe?g|webp|gif)$/i.test(shareFileType || shareFileName)
    const isDirectVideo = shareVideoUrl ? isDirectVideoUrl(shareVideoUrl) : false
    const sharedClass = sharedResource?.class_level ? 'Class ' + sharedResource.class_level : sharedResource?.grade_label || 'Physics'
    const shareThisPage = async () => {
      const shareData = { title: sharedResource?.title || 'Physics by Suraj Bhardwaj', text: 'Shared learning material · Physics by Suraj Bhardwaj', url: window.location.href }
      if (navigator.share) {
        try { await navigator.share(shareData); return } catch (err) { if ((err as Error)?.name === 'AbortError') return }
      }
      try { await navigator.clipboard.writeText(window.location.href); notify('Short PSB link copied.') }
      catch { notify(window.location.href) }
    }
    return <div className="app share-page">
      <main className="share-shell">
        <div className="share-brand">
          <PSBMark />
          <div><b>PHYSICS BY SURAJ BHARDWAJ</b><small>Concept to Clarity · PSB</small></div>
        </div>
        <section className="share-card">
          {sharePageLoading ? <div className="share-state"><div className="share-spinner" /><h2>Loading learning material…</h2><p>Opening a shared PSB lesson.</p></div>
            : sharePageError ? <div className="share-state"><h2>Material unavailable</h2><p>{sharePageError}</p><a className="share-button" href="/">Visit website</a></div>
            : sharedResource ? <>
              <div className="share-card-heading">
                <span className="eyebrow">SHARED {sharedKind === 'videos' ? 'VIDEO LESSON' : sharedKind === 'notes' ? 'STUDY NOTE' : 'STUDY RESOURCE'}</span>
                <button className="share-inline-button" onClick={() => void shareThisPage()}><Share2 size={15}/> Share</button>
              </div>
              <h1>{sharedResource.title}</h1>
              <p className="share-description">{sharedResource.description || 'Learning material from Physics by Suraj Bhardwaj.'}</p>
              <div className="share-meta">
                <span>{sharedClass}</span>
                <span>{sharedResource.subject || 'Physics'}</span>
                <span>{sharedResource.resource_type || sharedResource.topic || (sharedKind === 'videos' ? 'Video lesson' : 'Study material')}</span>
              </div>
              {shareFileLoading && <div className="share-state"><div className="share-spinner" /><p>Preparing the in-site viewer…</p></div>}
              {sharedKind === 'videos' && shareVideoUrl && <div className="share-viewer-frame">
                {isDirectVideo
                  ? <video src={shareVideoUrl} controls controlsList="nodownload noplaybackrate" disablePictureInPicture playsInline />
                  : <iframe src={getVideoEmbedUrl(shareVideoUrl)} title={sharedResource.title + ' video'} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
              </div>}
              {sharedKind === 'notes' && sharedResource.content && <article className="share-note-content">{sharedResource.content}</article>}
              {shareFileUrl && <div className="share-file-area">
                {isPdf && <PdfPreview url={shareFileUrl} title={sharedResource.title} cacheKey={sharedResource.file_path || sharedResource.external_url || sharedResource.title} />}
                {isImage && <img className="share-image-preview" src={shareFileUrl} alt={sharedResource.title} />}
                {!isPdf && !isImage && <div className="share-preview-message"><FileText size={24}/><b>Preview not available for this file type</b><p>Please ask the teacher for a PDF version so it can be viewed here without a download button.</p></div>}
              </div>}
              {shareExternalUrl && <div className="share-viewer-frame">
                <iframe src={sharedKind === 'videos' ? getVideoEmbedUrl(shareExternalUrl) : shareExternalUrl} title={sharedResource.title + ' embedded material'} sandbox="allow-scripts allow-same-origin allow-presentation" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              </div>}
              {!shareFileLoading && !shareVideoUrl && !shareFileUrl && !shareExternalUrl && !(sharedKind === 'notes' && sharedResource.content) && <div className="share-preview-message"><p>This material does not currently have an online preview.</p></div>}
              <p className="view-only-note">View-only experience. Download controls are hidden where the file viewer supports it.</p>
            </> : null}
        </section>
        <footer className="share-footer">A short sharing link from Physics by Suraj Bhardwaj · <a href="/">Open PSB website</a></footer>
      </main>
    </div>
  }

  return <div className="app">
    <div className={showSplash ? 'splash-screen is-visible' : 'splash-screen is-hidden'} aria-hidden={!showSplash}>
      <img src="/psb-logo-transparent.webp" alt="PSB logo" />
      <b>PHYSICS BY SURAJ BHARDWAJ</b>
      <span>Concept to Clarity</span>
    </div>
    {showNewYearGreeting && <div className="ny-welcome-overlay" role="dialog" aria-modal="true" aria-labelledby="ny-welcome-title">
      <div className="ny-welcome-backdrop" aria-hidden="true"/>
      <div className="ny-welcome-sky" aria-hidden="true">
        <div className="ny-firework ny-firework-one">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 30}deg) translateY(-36px)` }}/>)}</div>
        <div className="ny-firework ny-firework-two">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 30}deg) translateY(-30px)`}}/>)}</div>
        <div className="ny-firework ny-firework-three">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 30}deg) translateY(-26px)`}}/>)}</div>
        <div className="ny-firework ny-firework-four">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ transform: `rotate(${i * 30}deg) translateY(-33px)`}}/>)}</div>
      </div>
      <button type="button" className="ny-welcome-close" onClick={() => setShowNewYearGreeting(false)} aria-label="Close New Year greeting"><X size={20}/></button>
      <section className="ny-welcome-card">
        <div className="ny-welcome-kicker"><span/><Sparkles size={15}/> A NEW CHAPTER BEGINS <span/></div>
        <div className="ny-welcome-year">2027</div>
        <h1 id="ny-welcome-title">Happy New Year!</h1>
        <p className="ny-welcome-message">May this year bring you fresh ideas, stronger concepts, new opportunities and the confidence to reach every goal.</p>
        <div className="ny-welcome-signoff">Keep learning. Keep growing. Keep shining.</div>
        <button type="button" className="ny-welcome-continue" onClick={() => setShowNewYearGreeting(false)}>Explore Website <ArrowUpRight size={17}/></button>
        <span className="ny-welcome-footer">With best wishes · Physics by Suraj Bhardwaj</span>
      </section>
    </div>}
    <div className="new-year-marquee" role="region" aria-label="Happy New Year 2027 celebration">
      <div className="new-year-marquee-track" aria-hidden="true">
        <div className="new-year-marquee-group">
          <strong><Sparkles size={13}/> HAPPY NEW YEAR 2027</strong>
          <span>New year, new goals, new discoveries</span><i>✦</i>
          <span>Curiosity today. Confidence tomorrow.</span><i>✦</i>
          <span>Make every concept a little clearer.</span><i>✦</i>
        </div>
        <div className="new-year-marquee-group">
          <strong><Sparkles size={13}/> HAPPY NEW YEAR 2027</strong>
          <span>New year, new goals, new discoveries</span><i>✦</i>
          <span>Curiosity today. Confidence tomorrow.</span><i>✦</i>
          <span>Make every concept a little clearer.</span><i>✦</i>
        </div>
      </div>
    </div>
    <div className="topline"><span>PHYSICS, MADE CLEAR.</span><span>Learn with curiosity · Grow with confidence</span></div>
    <header className="header">
      <button className="brand" onClick={() => changeTab('home')} aria-label="Physics by Suraj Bhardwaj home"><PSBMark/><span><b>PHYSICS <i>BY SURAJ BHARDWAJ</i></b><small>Concept to Clarity · PSB</small></span></button>
      <nav className={mobile ? 'nav open' : 'nav'}>{nav.map(n => <button className={tab === n.id ? 'active' : ''} key={n.id} onClick={() => changeTab(n.id)}>{n.label}</button>)}</nav>
      <div className="header-actions">
        {staff && <button className="admin-chip" onClick={() => changeTab('admin')}><ShieldCheck size={15}/> Teacher panel</button>}
        {session ? <button className="account-btn" onClick={() => changeTab('account')}><UserRound size={16}/> My account</button> : <button className="account-btn" onClick={() => changeTab('account')}><LogIn size={16}/> Student login</button>}
        <button className="menu-btn" onClick={() => setMobile(!mobile)} aria-label="Toggle menu">{mobile ? <X/> : <Menu/>}</button>
      </div>
    </header>

    {tab === 'home' && <main>
      <section className="hero">
        <div className="hero-copy"><div className="eyebrow"><span/> A BETTER WAY TO UNDERSTAND PHYSICS</div><h1>Make sense of<br/><em>the universe.</em></h1>
          <p>Clear explanations, focused study material and purposeful practice — helping every concept move from confusion to clarity.</p>
          <div className="hero-actions"><button className="primary" onClick={() => changeTab('notes')}>Explore learning <ArrowUpRight size={17}/></button><button className="secondary" onClick={() => changeTab('about')}>Meet Suraj Sir</button></div>
          <div className="hero-foot"><span><b>{count}</b> published learning items</span><span>Designed for curious minds</span></div>
        </div>
        <div className="hero-art" aria-label="Animated three-dimensional atom illustration">
          <div className="atom-stage"><div className="atom-halo"/><div className="atom-orbit orbit-x"><i/></div><div className="atom-orbit orbit-y"><i/></div><div className="atom-orbit orbit-z"><i/></div><div className="atom-nucleus"><span/></div><div className="atom-dust dust-a"/><div className="atom-dust dust-b"/></div>
          <div className="float-card float-a"><span>01</span><b>Understand</b><small>Build strong foundations</small></div><div className="float-card float-b"><span>02</span><b>Practice</b><small>Learn by doing</small></div><div className="equation">E = mc²</div>
          <span className="new-year-star new-year-star-a" aria-hidden="true">✦</span>
          <span className="new-year-star new-year-star-b" aria-hidden="true">✧</span>
          <span className="new-year-star new-year-star-c" aria-hidden="true">✦</span>
        </div>
      </section>
      <section className="new-year-feature" aria-label="New Year 2027 learning inspiration">
        <div className="new-year-emblem" aria-hidden="true">
          <Sparkles size={18}/>
          <strong>2027</strong>
          <span>FRESH START</span>
        </div>
        <div className="new-year-feature-copy">
          <span className="new-year-feature-kicker">A NEW CHAPTER BEGINS</span>
          <h2>New year. <em>New discoveries.</em></h2>
          <p>Start 2027 with curiosity, stronger concepts and the confidence to keep learning.</p>
        </div>
        <button type="button" className="new-year-feature-cta" onClick={() => changeTab('notes')}>Start learning <ArrowUpRight size={16}/></button>
      </section>
      <section className="trust"><div><GraduationCap/><b>Concept-first teaching</b><span>Understand the why, not just the formula.</span></div><div><BookOpen/><b>Focused resources</b><span>Study material organised for learning.</span></div><div><ClipboardList/><b>Practice with purpose</b><span>Check your understanding as you grow.</span></div></section>
      <section className="section"><div className="section-head"><div><span className="eyebrow">YOUR LEARNING SPACE</span><h2>Choose your next step.</h2></div><button className="text-link" onClick={() => changeTab('notes')}>Browse all material <ArrowUpRight size={15}/></button></div>
        <div className="feature-grid">{nav.slice(0, 4).map((n, i) => <button className="feature" key={n.id} onClick={() => changeTab(n.id)}><span className="feature-no">0{i + 1}</span><span className="feature-icon">{i === 0 ? <BookOpen/> : i === 1 ? <Video/> : i === 2 ? <FileText/> : <ClipboardList/>}</span><b>{n.label}</b><small>{['Clear notes for focused revision.', 'Learn important ideas visually.', 'Extra material for deeper study.', 'Test what you have understood.'][i]}</small><span className="feature-arrow"><ArrowUpRight/></span></button>)}</div>
      </section>
      <section className="teacher-strip"><div><span className="eyebrow">YOUR GUIDE THROUGH PHYSICS</span><h2>Learn with Suraj Bhardwaj.</h2><p>Physics becomes easier when ideas are explained clearly, patiently and with purpose.</p></div><button className="secondary light" onClick={() => changeTab('about')}>Know more about Suraj Sir <ArrowUpRight size={16}/></button></section>
      <section className="section review-invite">
        <div className="section-head">
          <div><span className="eyebrow">STUDENT VOICES</span><h2>Real experiences. Real students.</h2>
            <p>{reviews.length ? reviews.length + ' verified student review' + (reviews.length === 1 ? '' : 's') + ' shared so far.' : 'Your experience can help another student find clarity.'}</p>
          </div>
          <button className="primary" onClick={() => changeTab('reviews')}>Read / write a review <ArrowUpRight size={16}/></button>
        </div>
      </section>
    </main>}

    {tab === 'posts' && <main className="page posts-page">
      <div className="page-intro"><span className="eyebrow">PSB STUDENT COMMUNITY</span><h1>Updates & posts<em>.</em></h1><p>Announcements, learning tips and updates shared by Suraj Sir. Join the conversation.</p></div>
      <div className="posts-feed">
        {visiblePosts.length ? visiblePosts.map(post => {
          const liked = myPostLikes.some(like => like.post_id === post.id)
          const commentsForPost = postComments.filter(comment => comment.post_id === post.id)
          return <article className="post-card" id={'post-' + post.id} key={post.id}>
            <div className="post-author-row"><div className="post-avatar"><PSBMark small/></div><div className="post-author-copy"><b>Suraj Bhardwaj</b><span>Physics Educator · {new Date(post.created_at).toLocaleString()}</span></div>{!post.is_published && staff && <span className="post-draft-label">DRAFT</span>}</div>
            <p className="post-body">{post.body}</p>
            {post.image_url && <a className="post-image-link" href={post.image_url} target="_blank" rel="noreferrer"><img className="post-image" src={post.image_url} alt="Post attachment" loading="lazy"/></a>}
            <div className="post-action-row">
              <button type="button" className={liked ? 'post-action is-liked' : 'post-action'} onClick={() => void togglePostLike(post)} aria-pressed={liked}><Heart size={18} fill={liked ? 'currentColor' : 'none'}/><span>{post.likes_count || 0} {post.likes_count === 1 ? 'Like' : 'Likes'}</span></button>
              <button type="button" className="post-action" onClick={() => document.getElementById('post-comments-' + post.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}><MessageSquare size={18}/><span>{post.comments_count || 0} Comments</span></button>
              <button type="button" className="post-action" onClick={() => void sharePost(post)}><Share2 size={17}/><span>Share</span></button>
            </div>
            <div className="post-comments" id={'post-comments-' + post.id}>
              {commentsForPost.length > 0 && <div className="post-comment-list">{commentsForPost.map(comment => <div className="post-comment" key={comment.id}><div><b>{comment.author_name}</b><span>{comment.body}</span><small>{new Date(comment.created_at).toLocaleString()}</small></div>{(staff || comment.user_id === session?.user?.id) && <button type="button" className="comment-delete" onClick={() => void deletePostComment(comment)} aria-label="Delete comment"><Trash2 size={14}/></button>}</div>)}</div>}
              {session ? <form className="post-comment-form" onSubmit={e => void submitPostComment(e, post)}><input aria-label="Write a comment" maxLength={2000} value={commentDrafts[post.id] || ''} onChange={e => setCommentDrafts(current => ({ ...current, [post.id]: e.target.value }))} placeholder="Write a comment…" required/><button type="submit" className="post-comment-send" aria-label="Post comment"><ArrowUpRight size={17}/></button></form> : <button type="button" className="post-signin-prompt" onClick={() => changeTab('account')}>Sign in to join the discussion</button>}
            </div>
          </article>
        }) : <div className="empty"><div className="empty-symbol"><MessageSquare/></div><h3>No posts yet</h3><p>When Suraj Sir shares an update, it will appear here.</p></div>}
      </div>
    </main>}

    {(['notes', 'videos', 'resources'] as ContentKey[]).includes(tab as ContentKey) && <main className="page"><div className="page-intro"><span className="eyebrow">THE LEARNING LIBRARY</span><h1>{tab === 'notes' ? 'Study notes' : tab === 'videos' ? 'Video lessons' : 'Learning resources'}<em>.</em></h1><p>Explore the latest material published by Suraj Bhardwaj.</p><button className="refresh" onClick={loadContent}><RefreshCw size={15}/> Refresh</button></div>{loading ? <div className="empty">Loading published material…</div> : cards(rows[tab as ContentKey], tab as ContentKey)}</main>}

    {tab === 'quizzes' && <main className="page"><div className="page-intro"><span className="eyebrow">PRACTICE & ASSESSMENTS</span><h1>{activeQuiz ? activeQuiz.title : quizResult ? 'Assessment results' : 'Quizzes & tests'}<em>.</em></h1><p>{activeQuiz ? 'Choose the best answer. The timer starts when you begin and submits your answers automatically at zero.' : 'Attempt practice quizzes and scheduled timed tests from Suraj Sir.'}</p></div>
      {activeQuiz && <form className="quiz-panel" onSubmit={submitQuiz}>
        <div className="quiz-topline">
          <span>{activeQuiz.subject || 'Physics'} · {activeQuiz.grade_label || 'All levels'} · {activeQuiz.assessment_type === 'test' ? 'Timed test' : 'Practice quiz'}</span>
          <span className={quizTimeLeft <= 60 ? 'quiz-countdown is-urgent' : 'quiz-countdown'}><Clock3 size={16}/> {Math.floor(quizTimeLeft / 60)}:{String(quizTimeLeft % 60).padStart(2, '0')} left</span>
          <button type="button" className="switch" onClick={leaveQuiz}>Exit</button>
        </div>
        <p className="quiz-auto-note">Unanswered questions receive zero marks when the timer ends. Your answers are saved as you go.</p>
        {quizQuestions.map((q, i) => <fieldset className="question" key={q.id}><legend><b>Q{i + 1}.</b> {q.prompt}</legend><div className="option-list">{(q.options as string[]).map((option, j) => <label className={answers[q.id] === j ? 'option selected' : 'option'} key={j}><input type="radio" name={q.id} checked={answers[q.id] === j} onChange={() => updateQuizAnswer(q.id, j)}/><span>{String.fromCharCode(65 + j)}.</span>{option}</label>)}</div></fieldset>)}
        <button className="primary full" disabled={busy || quizTimeLeft <= 0}>{busy ? 'Submitting…' : 'Submit ' + (activeQuiz.assessment_type === 'test' ? 'test' : 'quiz')} <ArrowUpRight size={17}/></button>
      </form>}
      {quizResult && <div className="result-panel"><Trophy size={38}/><span className="eyebrow">{quizResult.auto_submitted ? 'AUTOMATICALLY SUBMITTED' : 'YOUR RESULT'}</span><strong>{quizResult.score} / {quizResult.total_questions}</strong><b>{quizResult.percentage}% score</b><p>{quizResult.auto_submitted ? 'The time limit ended, so your saved answers were submitted automatically.' : quizResult.percentage >= 80 ? 'Excellent work. Keep building on these strong foundations.' : quizResult.percentage >= 50 ? 'Good effort. Review the explanations and try again.' : 'Keep practising. Every attempt makes the concepts clearer.'}</p><div className="result-details">{(quizResult.details || []).map((d: Row, i: number) => <div className="result-item" key={d.question_id}><b>{d.is_correct ? '✓' : '↻'} Question {i + 1}</b><span>{d.is_correct ? 'Correct' : 'Review this concept'}</span>{d.explanation && <p>{d.explanation}</p>}</div>)}</div><button className="secondary" onClick={leaveQuiz}>Back to quizzes</button></div>}
      {!activeQuiz && !quizResult && (loading ? <div className="empty">Loading quizzes and tests…</div> : cards(rows.quizzes, 'quizzes'))}
    </main>}

    {tab === 'about' && <main className="page about"><div className="page-intro"><span className="eyebrow">THE TEACHER BEHIND THE METHOD</span><h1>Clarity changes<br/><em>everything.</em></h1><p>Physics by Suraj Bhardwaj is built around one idea: when the concept is clear, the subject becomes approachable.</p></div>
      <div className="about-panel"><div className="teacher-portrait"><img src="/psb-logo-transparent.webp" alt="PSB Physics learning logo" /></div><div><span className="eyebrow">YOUR PHYSICS MENTOR</span><h2>Suraj Bhardwaj</h2><p>A science educator focused on helping students build strong fundamentals, understand the logic behind formulas and develop confidence through consistent practice.</p><p>This learning space brings together notes, video lessons, resources and quizzes in one place.</p><div className="teacher-tags"><span>Concept clarity</span><span>Focused learning</span><span>Physics</span></div></div></div>
    </main>}

    {tab === 'reviews' && <main className="page narrow">
      <div className="page-intro"><span className="eyebrow">STUDENT VOICES</span><h1>Reviews & feedback<em>.</em></h1>
        <p>Only signed-in students with a confirmed email address can submit one review per account.</p>
      </div>
      {!session ? <div className="form-card review-auth-card"><h2>Share your experience</h2><p>Sign in or create a student account before writing a review.</p><button className="primary full" onClick={() => changeTab('account')}>Sign in / create account <ArrowUpRight size={16}/></button></div>
        : hasReviewed ? <div className="empty review-thanks"><div className="empty-symbol"><Check/></div><h3>Thank you for your review.</h3><p>Your review has been submitted from this verified student account. One review per account is allowed.</p></div>
        : <form className="form-card review-form" onSubmit={submitReview}>
          <h2>Write a review</h2>
          <label>Your rating</label>
          <div className="rating-picker" role="radiogroup" aria-label="Choose a rating">
            {[1, 2, 3, 4, 5].map(value => <button key={value} type="button" role="radio" aria-checked={reviewDraft.rating === value} className={reviewDraft.rating >= value ? 'rating-star selected' : 'rating-star'} onClick={() => setReviewDraft({ ...reviewDraft, rating: value })}>★</button>)}
            <span>{reviewDraft.rating} / 5</span>
          </div>
          <label>Your experience<textarea required minLength={8} maxLength={500} value={reviewDraft.comment} onChange={e => setReviewDraft({ ...reviewDraft, comment: e.target.value })} placeholder="What helped you understand Physics better?" /></label>
          <small className="review-hint">Your name and class are taken from your registered profile and cannot be edited here.</small>
          <button className="primary full" disabled={busy}>{busy ? 'Submitting…' : 'Submit review'} <ArrowUpRight size={16}/></button>
        </form>}
      <section className="review-list-section">
        <div className="section-head"><div><span className="eyebrow">VERIFIED STUDENT FEEDBACK</span><h2>What students say</h2></div><span className="tiny-meta">{reviews.length} review{reviews.length === 1 ? '' : 's'}</span></div>
        {reviewLoading ? <div className="empty">Loading reviews…</div> : reviews.length ? <div className="review-list">{reviews.map(review => <article className="review-card" key={review.id}>
          <div className="review-card-head"><div><b>{review.display_name}</b><small>{review.class_level ? 'Class ' + review.class_level : 'Student'}</small></div><span className="review-stars" aria-label={review.rating + ' out of 5 stars'}>{'★'.repeat(Number(review.rating))}{'☆'.repeat(5 - Number(review.rating))}</span></div>
          <p>{review.comment}</p><time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString()}</time>
        </article>)}</div> : <div className="empty">No reviews have been submitted yet. Be the first student to share an experience.</div>}
      </section>
    </main>}

    {tab === 'account' && <main className="page narrow"><div className="page-intro"><span className="eyebrow">YOUR LEARNING ACCOUNT</span><h1>{session ? 'Your account' : authMode === 'signin' ? 'Welcome back' : 'Create your account'}<em>.</em></h1><p>{session ? 'Manage your student details and review your quiz progress.' : 'Sign in or create a student account to attempt quizzes and track progress.'}</p></div>
      {recovering ? <form className="form-card" onSubmit={updateRecoveryPassword}><h2>Set a new password</h2><label>New password<input required minLength={8} type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="At least 8 characters"/></label><button className="primary full" disabled={busy}>{busy ? 'Updating…' : 'Update password'} <Check size={16}/></button></form> : !session ? <form className="form-card" onSubmit={authMode === 'signin' ? signIn : signUp}>
        {authMode === 'signin' && <div className="google-auth-block">
          <button type="button" className="google-signin-button" onClick={() => void signInWithGoogle()} disabled={busy}>
            <GoogleBrandMark/><span>{busy ? 'Connecting…' : 'Continue with Google'}</span>
          </button>
          <p className="google-auth-note">First time here? Google will create your student account. By continuing, you agree to our <a href="/terms" target="_blank" rel="noreferrer">Terms &amp; Conditions</a> and <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.</p>
          <div className="auth-divider"><span>or continue with email</span></div>
        </div>}
        {authMode === 'signup' && <><label>Full name<input required minLength={2} value={name} onChange={e => setName(e.target.value)} placeholder="Your name"/></label><label>Class<select value={studentClass} onChange={e => setStudentClass(e.target.value)}>{[7, 8, 9, 10, 11, 12].map(n => <option value={String(n)} key={n}>Class {n}</option>)}</select></label></>}
        <label>Email address<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label>
        <label>Password<input required minLength={6} type="password" autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters"/></label>
        {authMode === 'signup' && <>
          <label className="consent-row">
            <input type="checkbox" required checked={acceptedTerms} onChange={e => setAcceptedTerms(e.target.checked)}/>
            <span>I have read and agree to the <a href="/terms" target="_blank" rel="noreferrer">Terms &amp; Conditions</a> and <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>. This is required to create my account.</span>
          </label>
          <label className="consent-row consent-row-optional">
            <input type="checkbox" checked={pushUpdatesConsent} onChange={e => setPushUpdatesConsent(e.target.checked)}/>
            <span><b>Optional:</b> I would like to receive new study updates from Physics by Suraj Bhardwaj as phone notifications. I understand that Chrome/Android will show a separate permission prompt, and I must choose Allow there. I can turn notifications off later.</span>
          </label>
        </>}
        <button className="primary full" disabled={busy}>{busy ? 'Please wait…' : authMode === 'signin' ? 'Sign in' : 'Create account'} <ArrowUpRight size={17}/></button>
        {authMode === 'signin' && <button type="button" className="switch" onClick={resetPassword} disabled={busy}>Forgot password? Send reset email</button>}
        <button type="button" className="switch" disabled={busy} onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}>{authMode === 'signin' ? 'New here? Create an account' : 'Already registered? Sign in'}</button>
      </form> : <div className="account-layout"><div className="account-summary"><UserRound/><b>{userEmail}</b><span>{staff ? 'Teacher account' : 'Student account'}</span><button className="secondary" onClick={signOut}><LogOut size={15}/> Sign out</button></div>
        <section className="push-settings-card" aria-labelledby="push-settings-title">
          <div className="push-settings-copy">
            <span className="eyebrow">PHONE NOTIFICATIONS</span>
            <h2 id="push-settings-title">New study updates, straight to your phone</h2>
            <p>Get a phone notification when Suraj Sir publishes a new post, notes, video lesson, resource, quiz or announcement.</p>
            <small>These are phone system notifications, not just messages inside the website. You can turn them off at any time.</small>
          </div>
          <button type="button" className={pushEnabled ? 'secondary push-settings-action' : 'primary push-settings-action'} onClick={() => void (pushEnabled ? disablePhoneNotifications() : enablePhoneNotifications())} disabled={pushBusy}>
            {pushBusy ? 'Please wait…' : pushEnabled ? <><BellOff size={17}/> Turn off notifications</> : <><Bell size={17}/> Enable phone notifications</>}
          </button>
        </section>
        <section className="push-settings-card" aria-labelledby="email-settings-title">
          <div className="push-settings-copy">
            <span className="eyebrow">EMAIL NOTIFICATIONS</span>
            <h2 id="email-settings-title">Study updates in your inbox</h2>
            <p>Receive an email when Suraj Sir publishes a new post, study note, video lesson, resource or quiz.</p>
            <small>Optional. Emails are sent only after you enable this setting. You can turn them off here anytime.</small>
          </div>
          <button type="button" className={emailUpdatesEnabled ? 'secondary push-settings-action' : 'primary push-settings-action'} onClick={() => void updateEmailPreference()} disabled={emailUpdatesBusy}>
            {emailUpdatesBusy ? 'Please wait…' : emailUpdatesEnabled ? <><Mail size={17}/> Turn off email updates</> : <><Mail size={17}/> Enable email updates</>}
          </button>
        </section>
        <form className="form-card" onSubmit={saveProfile}><h2>Student profile</h2><label>Full name<input value={profile.full_name} readOnly disabled/><small className="review-hint">Registered name is locked after account creation.</small></label><label>Class<input value={'Class ' + profile.class_level} readOnly disabled/><small className="review-hint">Registered class is locked after account creation.</small></label><label>Phone (optional)<input value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} placeholder="Your contact number"/></label><button className="primary full" disabled={busy}>Save contact number <Check size={16}/></button></form>
        <div className="history-panel"><h2><Trophy size={18}/> Recent quiz attempts</h2>{history.length ? history.map(h => <div className="history-row" key={h.id}><span>{rows.quizzes.find(q => q.id === h.quiz_id)?.title || 'Physics quiz'}</span><b>{h.score}/{h.total_questions}</b><small>{new Date(h.attempted_at).toLocaleDateString()}</small></div>) : <p>No quiz attempts yet. Start a quiz to see your progress here.</p>}</div>
      </div>}
    </main>}

    {tab === 'admin' && <main className="page"><div className="page-intro"><span className="eyebrow">SECURE TEACHER WORKSPACE</span><h1>Teacher panel<em>.</em></h1><p>Manage study material, quizzes, student messages and results.</p></div>
      {!session ? <div className="empty"><ShieldCheck/><h3>Sign in to continue</h3><button className="primary" onClick={() => changeTab('account')}>Open sign in</button></div> : !staff ? <div className="empty"><ShieldCheck/><h3>Activate teacher access</h3><p>Signed in as {userEmail}. Only the verified, authorised teacher email can activate this workspace.</p><button className="primary" disabled={busy} onClick={claimTeacher}>{busy ? 'Checking…' : 'Activate teacher access'}</button></div> : <>
        <div className="stats-grid"><div><BookOpen/><b>{publishedCount('notes')}</b><span>Published notes</span></div><div><Video/><b>{publishedCount('videos')}</b><span>Video lessons</span></div><div><ClipboardList/><b>{publishedCount('quizzes')}</b><span>Published quizzes</span></div><div><Mail/><b>{messages.filter(m => m.status === 'new').length}</b><span>New messages</span></div></div>
        <div className="admin-layout">
          <aside className="admin-side"><div className="admin-welcome"><ShieldCheck/><div><b>Teacher access active</b><small>{userEmail}</small></div><span className="live-pill">SECURE</span></div><div className="admin-help"><b>Publishing checklist</b><p>Choose Practice Quiz or Timed Test, set its duration and optional opening/closing time, create the draft, add each question and correct answer, then publish. Timed attempts auto-submit when the clock reaches zero.</p><p>Student files are stored in a private bucket and served with expiring links.</p></div></aside>
          <div className="admin-main">
            <form className="form-card admin-form" onSubmit={saveContent}><h2><Plus size={20}/> Publish learning material</h2>
              <label>Content type<select value={form.type} onChange={e => { const nextType = e.target.value; setForm({ ...form, type: nextType }); if (nextType !== "note" && nextType !== "resource") { setFile(null); if (fileInputRef.current) fileInputRef.current.value = "" } }}><option value="note">Study note / worksheet</option><option value="video">Video lesson</option><option value="resource">Resource / file</option><option value="quiz">Quiz (create draft)</option></select></label>
              <label>Title<input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Laws of Motion"/></label>
              <label>Description / note content<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Explain what students will learn…"/></label>
              <div className="form-row"><label>Subject<input value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}/></label><label>Class / level<select value={form.grade_label} onChange={e => setForm({ ...form, grade_label: e.target.value })}>{['All levels', 'Class 9', 'Class 10', 'Class 11', 'Class 12', 'JEE', 'NEET'].map(x => <option key={x}>{x}</option>)}</select></label></div>
              <label>Topic<input value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })} placeholder="Chapter / topic"/></label>
              {form.type === 'video' && <label>Video URL<input required type="url" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="YouTube or lesson link"/></label>}
              {form.type === 'resource' && <label>External URL (optional when a file is uploaded)<input type="url" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="https://…"/></label>}
              {form.type === 'note' && <label>External link (optional)<input type="url" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="https://…"/></label>}
              {form.type === 'quiz' && <>
                <div className="form-row">
                  <label>Assessment type<select value={form.assessment_type} onChange={e => setForm({ ...form, assessment_type: e.target.value })}><option value="quiz">Practice quiz</option><option value="test">Timed test / exam</option></select></label>
                  <label>Time limit (minutes)<input required type="number" min="1" max="240" value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })}/></label>
                </div>
                <div className="form-row">
                  <label>Opens at (optional)<input type="datetime-local" value={form.available_from} onChange={e => setForm({ ...form, available_from: e.target.value })}/><small className="review-hint">Leave blank to make it available as soon as Sir publishes it.</small></label>
                  <label>Stop new attempts at (optional)<input type="datetime-local" value={form.available_until} onChange={e => setForm({ ...form, available_until: e.target.value })}/><small className="review-hint">Students who have already started can finish their own timer.</small></label>
                </div>
              </>}
              {(form.type === 'note' || form.type === 'resource') && <label className="file-upload"><span><Upload size={17}/> Upload PDF / Word / PowerPoint / image (max 50 MB)</span><input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/jpeg,image/png" onChange={(e: ChangeEvent<HTMLInputElement>) => setFile(e.target.files?.[0] || null)}/>{file && <small>Selected: {file.name}</small>}</label>}
              <button className="primary full" disabled={busy}>{busy ? 'Saving…' : form.type === 'quiz' ? 'Create quiz draft' : 'Publish for students'} <ArrowUpRight size={17}/></button>
            </form>
            {selectedQuizId && <form className="form-card question-editor" onSubmit={addQuestion}><div className="editor-head"><h2><CircleHelp size={19}/> Add quiz question</h2><button type="button" className="switch" onClick={() => setSelectedQuizId('')}>Close</button></div>
              <label>Question<input required value={questionForm.prompt} onChange={e => setQuestionForm({ ...questionForm, prompt: e.target.value })} placeholder="Write the question"/></label>
              <div className="option-editor">{questionForm.options.map((opt, i) => <label key={i}>Option {String.fromCharCode(65 + i)}<input required value={opt} onChange={e => setQuestionForm({ ...questionForm, options: questionForm.options.map((v, j) => j === i ? e.target.value : v) })}/></label>)}</div>
              <label>Correct answer<select value={String(questionForm.correct)} onChange={e => setQuestionForm({ ...questionForm, correct: Number(e.target.value) })}>{questionForm.options.map((_, i) => <option value={i} key={i}>Option {String.fromCharCode(65 + i)}</option>)}</select></label>
              <label>Explanation (optional)<textarea value={questionForm.explanation} onChange={e => setQuestionForm({ ...questionForm, explanation: e.target.value })}/></label>
              <div className="row-actions"><button className="secondary" type="submit" disabled={busy}>Add question <Plus size={15}/></button><button className="primary" type="button" disabled={busy} onClick={publishQuiz}>Publish quiz <ArrowUpRight size={15}/></button></div>
            </form>}
          </div>
        </div>
        <section className="manager-section post-admin-section" id="post-admin-composer">
          <div className="section-head"><div><span className="eyebrow">STUDENT COMMUNITY</span><h2>{editingPostId ? 'Edit post' : 'Create a post'}</h2><p>Share an announcement, study tip or image with all students.</p></div></div>
          <form className="form-card post-composer" onSubmit={savePost}>
            <label>Post text<textarea required minLength={2} maxLength={5000} value={postDraft.body} onChange={e => setPostDraft({ ...postDraft, body: e.target.value })} placeholder="What would you like to share with students?"/></label>
            <label>Image URL (optional)<input type="url" value={postDraft.image_url} onChange={e => setPostDraft({ ...postDraft, image_url: e.target.value })} placeholder="https://…"/></label>
            <label className="check-line"><input type="checkbox" checked={postDraft.is_published} onChange={e => setPostDraft({ ...postDraft, is_published: e.target.checked })}/> Publish immediately (uncheck to save as draft)</label>
            <div className="row-actions"><button type="button" className="secondary" onClick={() => { setEditingPostId(''); setPostDraft({ body: '', image_url: '', is_published: true }) }}>Clear</button><button className="primary" disabled={busy}>{busy ? 'Saving…' : editingPostId ? 'Save post' : 'Publish post'} <ArrowUpRight size={16}/></button></div>
          </form>
          {posts.length ? <div className="manage-list post-manage-list">{posts.map(post => <div className="manage-item" key={post.id}><div><span className="card-meta">{post.is_published ? 'PUBLISHED' : 'DRAFT'} · {post.likes_count || 0} likes · {post.comments_count || 0} comments</span><b>{post.body.slice(0, 130)}{post.body.length > 130 ? '…' : ''}</b><small>{new Date(post.created_at).toLocaleString()}</small></div><div className="manage-actions"><button title="Edit post" onClick={() => editPost(post)}><Pencil size={15}/></button><button title={post.is_published ? 'Unpublish post' : 'Publish post'} onClick={() => void togglePostPublished(post)}><Eye size={15}/></button><button className="danger" title="Delete post" onClick={() => void deletePost(post)}><Trash2 size={15}/></button></div></div>)}</div> : <div className="empty">No posts have been created yet.</div>}
        </section>
        <section className="manager-section"><div className="section-head"><div><span className="eyebrow">CONTENT CONTROL</span><h2>Manage published material</h2></div><button className="refresh" onClick={loadContent}><RefreshCw size={14}/> Refresh</button></div>
          {contentRows.length ? <div className="manage-list">{contentRows.map(item => <div className="manage-item" key={item.id}><div><span className="card-meta">{labelFor[item._key as ContentKey]} · {item.is_published ? 'PUBLISHED' : 'DRAFT'}</span><b>{item.title}</b><small>{item.description || item.topic || 'No description'}</small></div><div className="manage-actions"><button title="Edit" onClick={() => setEditing({
              id: item.id, table: item._table, title: item.title, description: item.description || '', is_published: item.is_published,
              duration_minutes: item.duration_minutes || 20, assessment_type: item.assessment_type || 'quiz',
              available_from: item.available_from ? new Date(new Date(item.available_from).getTime() - new Date(item.available_from).getTimezoneOffset() * 60000).toISOString().slice(0,16) : '',
              available_until: item.available_until ? new Date(new Date(item.available_until).getTime() - new Date(item.available_until).getTimezoneOffset() * 60000).toISOString().slice(0,16) : ''
            })}><Pencil size={15}/></button><button title={item.is_published ? 'Unpublish' : 'Publish'} onClick={() => togglePublished(item._table, item)}><Eye size={15}/></button><button className="danger" title="Delete" onClick={() => removeContent(item._table, item.id)}><Trash2 size={15}/></button></div></div>)}</div> : <div className="empty">No content has been published yet.</div>}
          {editing && <form className="form-card edit-form" onSubmit={updateContent}><h3>Edit item</h3><label>Title<input required value={editing.title} onChange={e => setEditing({ ...editing, title: e.target.value })}/></label><label>Description<textarea value={editing.description} onChange={e => setEditing({ ...editing, description: e.target.value })}/></label>
            {editing.table === 'quizzes' && <>
              <div className="form-row"><label>Assessment type<select value={editing.assessment_type || 'quiz'} onChange={e => setEditing({ ...editing, assessment_type: e.target.value })}><option value="quiz">Practice quiz</option><option value="test">Timed test / exam</option></select></label><label>Time limit (minutes)<input required type="number" min="1" max="240" value={editing.duration_minutes} onChange={e => setEditing({ ...editing, duration_minutes: e.target.value })}/></label></div>
              <div className="form-row"><label>Opens at<input type="datetime-local" value={editing.available_from || ''} onChange={e => setEditing({ ...editing, available_from: e.target.value })}/></label><label>Stop new attempts at<input type="datetime-local" value={editing.available_until || ''} onChange={e => setEditing({ ...editing, available_until: e.target.value })}/></label></div>
            </>}
            <label className="check-line"><input type="checkbox" checked={editing.is_published} onChange={e => setEditing({ ...editing, is_published: e.target.checked })}/> Visible to students</label><div className="row-actions"><button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button><button className="primary" disabled={busy}>Save changes</button></div></form>}
        </section>
        <section className="manager-section"><div className="section-head"><div><span className="eyebrow">STUDENT SUPPORT</span><h2>Contact inbox</h2></div><span className="tiny-meta">{messages.length} messages</span></div>
          {messages.length ? <div className="inbox-list">{messages.map(m => <article className="inbox-item" key={m.id}><div className="inbox-title"><b>{m.subject}</b><span className={m.status === 'new' ? 'status-new' : 'status-done'}>{m.status}</span></div><p>{m.message}</p><small>{m.name} · {m.email} · {new Date(m.created_at).toLocaleString()}</small><div className="row-actions"><a className="text-link" href={'mailto:' + encodeURIComponent(m.email) + '?subject=' + encodeURIComponent('Re: ' + m.subject)}><Mail size={14}/> Reply by email</a>{m.status === 'new' && <button className="switch" onClick={() => setMessageStatus(m, 'resolved')}>Mark resolved <Check size={14}/></button>}</div></article>)}</div> : <div className="empty">No student messages yet.</div>}
        </section>
        <section className="manager-section"><div className="section-head"><div><span className="eyebrow">ASSESSMENT INSIGHTS</span><h2>Quiz submissions</h2></div><span className="tiny-meta">{submissions.length} attempts</span></div>
          {submissions.length ? <div className="manage-list">{submissions.map(s => <div className="manage-item" key={s.id}><div><b>{rows.quizzes.find(q => q.id === s.quiz_id)?.title || 'Physics quiz'}</b><small>Student ID: {s.user_id || 'Guest'} · {new Date(s.attempted_at).toLocaleString()} · {s.auto_submitted ? 'AUTO-SUBMITTED' : 'Submitted manually'}</small></div><strong>{s.score}/{s.total_questions}</strong></div>)}</div> : <div className="empty">Quiz attempts will appear here as students complete quizzes.</div>}
        </section>
      </>}
    </main>}

    {tab === 'terms' && <main className="page legal-page">
      <div className="page-intro"><span className="eyebrow">PSB WEBSITE POLICIES</span><h1>Terms &amp; Conditions<em>.</em></h1><p>Effective date: 22 December 2026</p></div>
      <article className="legal-content">
        <p>These Terms &amp; Conditions explain the rules for using the Physics by Suraj Bhardwaj website (the “Website”). By creating an account, you agree to these terms. The Privacy Policy explains how account and website information is handled.</p>
        <h2>1. Accounts</h2>
        <p>Provide a valid email address and accurate account details. Keep your password private and use your own account. Email verification may be required before account features are available. You are responsible for activity carried out through your signed-in account.</p>
        <h2>2. Learning content</h2>
        <p>The Website may provide notes, worksheets, video lessons, resources, quizzes, tests, posts and announcements. Content is provided for learning and educational support. Teachers may update, replace, schedule or remove materials. Availability and access may change.</p>
        <h2>3. Student posts and comments</h2>
        <p>Use posts, likes and comments respectfully. Do not submit abusive, unlawful, misleading, threatening or infringing content, or attempt to disrupt the Website. Content that violates these rules may be removed and access may be restricted.</p>
        <h2>4. Quizzes and tests</h2>
        <p>Follow the instructions and time limits shown for each quiz or test. Timed assessments may be automatically submitted when their time expires. Results are learning records and should not be treated as a guarantee of examination or academic outcomes.</p>
        <h2>5. Phone notifications</h2>
        <p>Phone push notifications are optional. Ticking the optional signup preference records your request to receive new study updates, but it does not grant browser or Android permission. Your browser or device must separately show a permission prompt and you must choose Allow. You can turn notifications off in your account settings or in your device/browser settings. Delivery depends on your browser, device, network and notification settings.</p>
        <h2>6. Emails and account messages</h2>
        <p>The Website may send necessary account and security emails, such as email verification and password recovery messages. Optional study-update emails are off by default and will only be sent after you enable Email Notifications in your account settings. These updates may cover new posts, notes, video lessons, resources and published quizzes. You can turn them off at any time in the same settings.</p>
        <h2>7. Third-party services and external links</h2>
        <p>The Website uses third-party infrastructure for account authentication, database and file storage, and browser push delivery. External video, resource and website links may be governed by their own providers’ terms and privacy practices.</p>
        <h2>8. Intellectual property</h2>
        <p>Unless stated otherwise, Website branding and learning materials are owned by or used with permission by their respective rights holders. Do not copy, republish or commercially distribute materials without permission from the relevant rights holder.</p>
        <h2>9. Availability and changes</h2>
        <p>We aim to keep the Website useful and available but cannot guarantee uninterrupted access, error-free operation or delivery of every notification. These terms may be updated; the effective date above will be revised when a new version is published.</p>
        <h2>10. Contact</h2>
        <p>For questions about these terms, use the <a href="/contact">Website contact form</a>.</p>
        <p className="legal-policy-link">See also the <a href="/privacy">Privacy Policy</a>.</p>
      </article>
    </main>}

    {tab === 'privacy' && <main className="page legal-page">
      <div className="page-intro"><span className="eyebrow">PSB WEBSITE POLICIES</span><h1>Privacy Policy<em>.</em></h1><p>Effective date: 24 November 2026</p></div>
      <article className="legal-content">
        <p>This Privacy Policy describes information handled by the Physics by Suraj Bhardwaj website (“Website”) and how it is used to provide learning and account features.</p>
        <h2>1. Information you provide</h2>
        <p>When you create an account, the Website processes your name, email address, class level and authentication details. You may optionally provide a phone number. Contact forms, posts and comments contain information you choose to submit.</p>
        <h2>2. Learning activity</h2>
        <p>The Website may store quiz attempts and results, post likes and comments, reviews, and other activity needed to provide learning and community features.</p>
        <h2>3. Phone notification data</h2>
        <p>Only after you opt in and separately allow notifications in your browser/device, the Website stores a push subscription for that device. This includes a browser-provided endpoint and encryption keys needed to deliver notifications. The subscription is associated with your account so it can be removed when you turn notifications off. A push provider may process delivery requests.</p>
        <h2>4. Email notification preferences</h2>
        <p>Email study updates are disabled by default. If you enable them, the Website stores your account ID, whether the preference is enabled and the time you gave consent. Resend processes your email address and the update content to deliver messages about new posts and published learning materials. You can revoke this optional preference in your account settings at any time.</p>
        <h2>5. How information is used</h2>
        <p>Information is used to create and secure accounts, verify email addresses, provide learning materials, operate quizzes and posts, respond to contact requests, maintain the Website and send the account or optional update messages you have chosen to receive.</p>
        <h2>6. Service providers</h2>
        <p>Authentication, database and file-storage services are provided through Supabase. Optional email study updates are delivered through Resend. Browser push messages are delivered through the browser/device push service. These providers process information as needed to operate their services under their own policies and terms.</p>
        <h2>7. Sharing and public content</h2>
        <p>Your email address and password are not shown publicly by the Website. Your comments, posts, likes, reviews or display name may be visible to other visitors where the relevant feature displays them. Do not put private information into public posts or comments.</p>
        <h2>8. Security and retention</h2>
        <p>The Website uses access controls and service-provider security features to protect account data. No internet service can guarantee absolute security. Information is retained for as long as needed to operate the account and related learning records, meet operational requirements, or handle disputes and security issues.</p>
        <h2>9. Your choices</h2>
        <p>You can decline optional email study updates or turn them off in account settings. You can also turn off phone notifications in account settings or revoke browser/device permission. Contact the Website through its contact form with questions or requests about your account information.</p>
        <h2>10. Changes to this policy</h2>
        <p>This policy may be updated as Website features change. The effective date at the top indicates the current published version.</p>
        <h2>11. Contact</h2>
        <p>For privacy questions or requests, use the <a href="/contact">Website contact form</a>.</p>
        <p className="legal-policy-link">See also the <a href="/terms">Terms &amp; Conditions</a>.</p>
      </article>
    </main>}

    {tab === 'contact' && <main className="page narrow"><div className="page-intro"><span className="eyebrow">GET IN TOUCH</span><h1>Let's connect<em>.</em></h1><p>Send a message about classes, learning material or anything related to Physics by Suraj Bhardwaj.</p></div><form className="form-card" onSubmit={sendContact}>
      <label>Your name<input required minLength={2} maxLength={100} value={contact.name} onChange={e => setContact({ ...contact, name: e.target.value })}/></label>
      <label>Email address<input required type="email" maxLength={254} value={contact.email} onChange={e => setContact({ ...contact, email: e.target.value })}/></label>
      <label>Subject<input required minLength={2} maxLength={180} value={contact.subject} onChange={e => setContact({ ...contact, subject: e.target.value })} placeholder="What would you like to ask?"/></label>
      <label>Class (optional)<select value={contact.class_level} onChange={e => setContact({ ...contact, class_level: e.target.value })}><option value="">Select class</option>{[7, 8, 9, 10, 11, 12].map(n => <option key={n} value={String(n)}>Class {n}</option>)}</select></label>
      <label>Message<textarea required minLength={10} maxLength={3000} value={contact.message} onChange={e => setContact({ ...contact, message: e.target.value })}/></label>
      <button className="primary full" disabled={busy}>Send message <ArrowUpRight size={17}/></button></form></main>}

    {reviews.length > 0 && <aside className="review-ticker" aria-label="Live student reviews">
      <div className="review-ticker-title"><span className="ticker-live-dot"/> LIVE REVIEWS</div>
      <div className="review-ticker-viewport">
        <div className="review-ticker-track">
          {[0, 1].map(copy => <div className="review-ticker-group" key={copy} aria-hidden={copy === 1}>
            {reviews.map(review => <div className="review-ticker-item" key={copy + '-' + review.id}>
              <div className="ticker-author"><b>{review.display_name}</b><small>{review.class_level ? 'Class ' + review.class_level : 'Student'}</small></div>
              <span className="ticker-stars" aria-label={review.rating + ' out of 5 stars'}>{'★'.repeat(Number(review.rating))}</span>
              <span className="ticker-comment">{review.comment}</span>
            </div>)}
          </div>)}
        </div>
      </div>
      <button className="review-ticker-link" onClick={() => changeTab('reviews')}>View all</button>
    </aside>}
    {session?.user && !staff && pushStatusLoaded && !pushEnabled && pushPromptVisible && !pendingVerificationEmail && <div className="verification-overlay" role="presentation">
      <section className="verification-dialog" role="dialog" aria-modal="true" aria-labelledby="push-prompt-title" aria-describedby="push-prompt-description">
        <div className="verification-icon"><Bell size={28}/></div>
        <span className="eyebrow">STAY UPDATED</span>
        <h2 id="push-prompt-title">Turn on study notifications</h2>
        <p id="push-prompt-description">Get notified when Suraj Sir shares new posts, notes, video lessons, resources and quizzes.</p>
        <button type="button" className="primary full" onClick={() => void enablePhoneNotifications()} disabled={pushBusy}>
          {pushBusy ? 'Please wait…' : 'Enable notifications'} <Bell size={17}/>
        </button>
        <button type="button" className="secondary full" onClick={() => setPushPromptVisible(false)} disabled={pushBusy}>Not now</button>
        <small className="verification-wait-note">You can enable notifications later from your Account page. Your browser will ask for permission separately.</small>
      </section>
    </div>}
    {pendingVerificationEmail && <div className="verification-overlay" role="presentation">
      <section className="verification-dialog" role="dialog" aria-modal="true" aria-labelledby="verification-title" aria-describedby="verification-description">
        <div className="verification-icon"><Mail size={28}/></div>
        <span className="eyebrow">ONE LAST STEP</span>
        <h2 id="verification-title">Verify your email</h2>
        <p id="verification-description">A verification email has been sent to</p>
        <strong className="verification-address">{pendingVerificationEmail}</strong>
        <p className="verification-instructions">Open the email from Physics by Suraj Bhardwaj and tap <b>Confirm Email</b>. Keep this page open while you verify your address.</p>
        <button type="button" className="secondary full verification-back-button" onClick={returnToSignup} disabled={verificationCheckBusy}>← Back to sign up</button>
        <button className="primary full verification-check-button" onClick={() => void checkEmailVerification()} disabled={verificationCheckBusy}>
          {verificationCheckBusy ? 'Checking verification…' : "I've verified my email"}
          <RefreshCw size={17}/>
        </button>
        <small className="verification-wait-note">This screen will stay here until your email is verified.</small>
        <p className="verification-spam-note">Can't find the email? Check your Spam or Promotions folder.</p>
      </section>
    </div>}
    {notice && <div className="notice" role="status" aria-live="polite">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}
    {activeMaterial && <div className="material-viewer-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setActiveMaterial(null) }}>
      <section className="material-viewer" role="dialog" aria-modal="true" aria-labelledby="material-viewer-title">
        <header className="material-viewer-header">
          <div><span className="eyebrow">PSB IN-SITE VIEWER</span><h2 id="material-viewer-title">{activeMaterial.title}</h2><small>{activeMaterial.subject || 'Physics'} · {activeMaterial.grade_label || activeMaterial.class_level || 'All levels'}</small></div>
          <div className="material-viewer-actions">
            {activeMaterial._key !== 'quizzes' && <button className="share-inline-button" onClick={() => void shareContent(activeMaterial, activeMaterial._key as ContentKey)} disabled={busy}><Share2 size={15}/> Share</button>}
            <button className="viewer-close" onClick={() => setActiveMaterial(null)} aria-label="Close viewer"><X size={20}/></button>
          </div>
        </header>
        <div className="material-viewer-body" onContextMenu={e => e.preventDefault()}>
          {materialLoading ? <div className="share-state"><div className="share-spinner"/><p>Preparing secure preview…</p></div>
            : materialError ? <div className="share-preview-message"><p>{materialError}</p></div>
            : activeMaterial._key === 'videos' && materialUrl
              ? <div className="share-viewer-frame">{isDirectVideoUrl(materialUrl) ? <video src={materialUrl} controls controlsList="nodownload noplaybackrate" disablePictureInPicture playsInline/> : <iframe src={getVideoEmbedUrl(materialUrl)} title={activeMaterial.title + ' video'} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}</div>
              : materialUrl && /\.pdf(?:$|[?#])/i.test(activeMaterial.file_path || materialUrl)
                ? <PdfPreview url={materialUrl} title={activeMaterial.title} cacheKey={activeMaterial.file_path || activeMaterial.external_url || activeMaterial.id || activeMaterial.title} />
                : materialUrl && /\.(png|jpe?g|webp|gif)(?:$|[?#])/i.test(activeMaterial.file_path || materialUrl)
                  ? <img className="share-image-preview" src={materialUrl} alt={activeMaterial.title}/>
                  : materialUrl && activeMaterial.file_path
                    ? <div className="share-preview-message"><FileText size={25}/><b>Preview not available for this file type</b><p>Please ask the teacher for a PDF version for in-site viewing.</p></div>
                    : materialUrl
                      ? <div className="share-viewer-frame"><iframe src={materialUrl} title={activeMaterial.title + ' embedded material'} sandbox="allow-scripts allow-same-origin allow-presentation" allowFullScreen/></div>
                      : activeMaterial.content
                        ? <article className="share-note-content">{activeMaterial.content}</article>
                        : <div className="share-preview-message"><p>No preview is available for this material.</p></div>}
        </div>
        <footer className="view-only-note">Viewing mode · Download controls are hidden where supported. Screen capture cannot be completely prevented in a browser.</footer>
      </section>
    </div>}
    <footer className="footer"><div className="brand footer-brand"><PSBMark small/><span><b>PHYSICS <i>BY SURAJ BHARDWAJ</i></b><small>Concept to Clarity · PSB</small></span></div><div className="footer-links">{['home', ...nav.map(x => x.id), 'terms', 'privacy'].map(x => <button key={x} onClick={() => changeTab(x as Tab)}>{x === 'home' ? 'Home' : x === 'posts' ? 'Posts' : x === 'about' ? 'About' : x === 'contact' ? 'Contact' : x === 'reviews' ? 'Reviews' : x === 'terms' ? 'Terms & Conditions' : x === 'privacy' ? 'Privacy Policy' : labelFor[x as ContentKey] || x}</button>)}</div><small>© {new Date().getFullYear()} Physics by Suraj Bhardwaj. PSB.</small></footer>
  </div>
}
