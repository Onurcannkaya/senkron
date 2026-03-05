// src/App.jsx
import { useEffect, useState, useCallback, useRef } from 'react'
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addDays, addMonths, subMonths, addWeeks, subWeeks,
  isSameMonth, isSameDay, isToday, parseISO, startOfDay,
  getDay, getDaysInMonth
} from 'date-fns'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import confetti from 'canvas-confetti'
import { tr } from 'date-fns/locale'
import {
  ChevronLeft, ChevronRight, Plus, Calendar, CheckSquare,
  Users, Bell, Menu, X, Search, LogOut, Settings,
  Building2, GraduationCap, Heart, MoreHorizontal,
  Clock, MapPin, User, Check, HelpCircle, XCircle,
  Loader2, AlertCircle, ChevronDown, Trash2, Edit2,
  CalendarDays, LayoutGrid, List, Filter, Sun, Moon,
  Zap, Tag, UserPlus, CheckCircle2, Circle, ArrowRight,
  Wifi, WifiOff, KanbanSquare, BarChart2
} from 'lucide-react'
import {
  supabase, authHelpers, eventHelpers, taskHelpers, categoryHelpers,
  notificationHelpers, profileHelpers, realtimeHelpers
} from './lib/supabase'
import useAppStore from './store/useAppStore'
import KanbanBoard from './components/KanbanBoard'
import FocusMode from './components/FocusMode'

// ── Utility ──────────────────────────────────────────────────
const cn = (...classes) => classes.filter(Boolean).join(' ')

function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3
  const φ1 = lat1 * Math.PI / 180
  const φ2 = lat2 * Math.PI / 180
  const Δφ = (lat2 - lat1) * Math.PI / 180
  const Δλ = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const CATEGORY_COLORS = {
  '#f59e0b': { bg: 'bg-amber-400', text: 'text-amber-600', border: 'border-amber-400', dot: '#f59e0b' },
  '#0ea5e9': { bg: 'bg-sky-500', text: 'text-sky-600', border: 'border-sky-500', dot: '#0ea5e9' },
  '#10b981': { bg: 'bg-emerald-500', text: 'text-emerald-600', border: 'border-emerald-500', dot: '#10b981' },
  '#64748b': { bg: 'bg-slate-200', text: 'text-slate-600', border: 'border-slate-300', dot: '#64748b' },
  '#ef4444': { bg: 'bg-rose-500', text: 'text-rose-600', border: 'border-rose-500', dot: '#ef4444' },
}

const PRIORITY_MAP = {
  low: { label: 'Düşük', color: 'text-slate-500', bg: 'bg-slate-100' },
  medium: { label: 'Orta', color: 'text-sky-600', bg: 'bg-sky-100' },
  high: { label: 'Yüksek', color: 'text-orange-600', bg: 'bg-orange-100' },
  urgent: { label: 'Acil', color: 'text-rose-600', bg: 'bg-rose-100' },
}

const STATUS_MAP = {
  todo: { label: 'Yapılacaklar', icon: Circle, color: 'text-slate-500' },
  in_progress: { label: 'Devam Edenler', icon: Loader2, color: 'text-sky-500' },
  done: { label: 'Tamamlananlar', icon: CheckCircle2, color: 'text-emerald-500' },
  cancelled: { label: 'İptal', icon: XCircle, color: 'text-red-500' },
}

const RSVP_MAP = {
  pending: { label: 'Bekliyor', icon: HelpCircle, color: 'text-slate-500' },
  accepted: { label: 'Katılacağım', icon: Check, color: 'text-emerald-500' },
  maybe: { label: 'Belirsiz', icon: HelpCircle, color: 'text-sky-600' },
  declined: { label: 'Katılamayacağım', icon: XCircle, color: 'text-red-500' },
}

// ── Toast ─────────────────────────────────────────────────────
let toastIdCounter = 0
const toastListeners = new Set()
const toastQueue = []

function emitToast(toast) {
  const id = ++toastIdCounter
  const t = { id, ...toast }
  toastQueue.push(t)
  toastListeners.forEach((l) => l([...toastQueue]))
  setTimeout(() => {
    const idx = toastQueue.findIndex((x) => x.id === id)
    if (idx !== -1) toastQueue.splice(idx, 1)
    toastListeners.forEach((l) => l([...toastQueue]))
  }, toast.duration || 4000)
}

const toast = {
  success: (title, body) => emitToast({ type: 'success', title, body }),
  error: (title, body) => emitToast({ type: 'error', title, body }),
  info: (title, body) => emitToast({ type: 'info', title, body }),
}

function ToastContainer() {
  const [toasts, setToasts] = useState([])
  useEffect(() => {
    toastListeners.add(setToasts)
    return () => toastListeners.delete(setToasts)
  }, [])
  if (!toasts.length) return null
  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 w-80">
      {toasts.map((t) => (
        <div key={t.id} className={cn(
          'flex items-start gap-3 p-4 rounded-xl border shadow-lg backdrop-blur-sm',
          'animate-in slide-in-from-right duration-300',
          t.type === 'success' ? 'bg-white border-emerald-200' :
            t.type === 'error' ? 'bg-white border-red-200' :
              'bg-white border-slate-200'
        )}>
          <div className={cn(
            'w-2 h-2 rounded-full mt-1 shrink-0',
            t.type === 'success' ? 'bg-emerald-500' :
              t.type === 'error' ? 'bg-red-500' : 'bg-amber-9500'
          )} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900">{t.title}</p>
            {t.body && <p className="text-xs text-slate-500 mt-0.5">{t.body}</p>}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── PWA Offline Banner ────────────────────────────────────────
function OfflineBanner() {
  const [offline, setOffline] = useState(!navigator.onLine)
  useEffect(() => {
    const on = () => setOffline(false)
    const off = () => setOffline(true)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  if (!offline) return null
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2
                    bg-white border border-slate-200 rounded-full px-4 py-2 text-xs text-slate-500 shadow-lg">
      <WifiOff size={12} className="text-sky-600" />
      Çevrimdışı moddasın — değişiklikler senkronize edilecek
    </div>
  )
}

// ── Auth Page ─────────────────────────────────────────────────
function AuthPage({ onAuth }) {
  const [mode, setMode] = useState('login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ email: '', password: '', username: '', full_name: '' })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'login') {
        const { data, error: err } = await authHelpers.signIn({ email: form.email, password: form.password })
        if (err) throw err
        onAuth(data.user, data.session)
      } else {
        const { data, error: err } = await authHelpers.signUp(form)
        if (err) throw err
        if (data.user) onAuth(data.user, data.session)
        else setError('E-postanı doğrulamak için kutuna bak.')
      }
    } catch (err) {
      setError(err.message || 'Bir hata oluştu.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-br from-amber-900/10 via-transparent to-zinc-900/40" />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-500 flex items-center justify-center border border-amber-400 shadow-lg">
              <CalendarDays size={24} className="text-white" />
            </div>
            <span className="text-3xl font-extrabold text-slate-900 tracking-tight drop-shadow-sm">Senkron</span>
          </div>
          <p className="text-sm text-slate-500 font-medium">Sosyal takvim & görev yönetimi</p>
        </div>

        <div className="bg-white/95 backdrop-blur-xl border border-slate-200 rounded-3xl p-8 shadow-2xl">
          {/* Tabs */}
          <div className="flex rounded-xl bg-slate-100 p-1 mb-6">
            {['login', 'register'].map((m) => (
              <button key={m} onClick={() => setMode(m)}
                className={cn('flex-1 text-sm font-semibold py-2.5 rounded-lg transition-all',
                  mode === m
                    ? 'bg-white text-slate-900 shadow-md'
                    : 'text-slate-500 hover:text-slate-500')}>
                {m === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="text-xs font-semibold text-slate-500 mb-1.5 block uppercase tracking-wide">Ad Soyad</label>
                  <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="Ahmet Yılmaz" required
                    className="w-full bg-slate-50/80 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900
                               placeholder:text-slate-500 focus:outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/20 transition-all" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 mb-1.5 block uppercase tracking-wide">Kullanıcı Adı</label>
                  <input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="ahmet_yilmaz" required
                    className="w-full bg-slate-50/80 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900
                               placeholder:text-slate-500 focus:outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/20 transition-all" />
                </div>
              </>
            )}
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1.5 block uppercase tracking-wide">E-posta</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="ahmet@ornek.com" required
                className="w-full bg-slate-50/80 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900
                           placeholder:text-slate-500 focus:outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/20 transition-all" />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1.5 block uppercase tracking-wide">Şifre</label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••" required minLength={6}
                className="w-full bg-slate-50/80 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900
                           placeholder:text-slate-500 focus:outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/20 transition-all" />
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-red-950/50 border border-red-900 rounded-xl px-4 py-3">
                <AlertCircle size={14} className="text-red-500 mt-0.5 shrink-0" />
                <p className="text-xs text-red-400 font-medium">{error}</p>
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-slate-100 disabled:cursor-not-allowed
                         text-white font-bold py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2 mt-3
                         shadow-lg shadow-sky-500/50/10 hover:shadow-xl hover:shadow-sky-500/50/20 hover:scale-[1.01] active:scale-[0.99]">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {mode === 'login' ? 'Giriş Yap' : 'Hesap Oluştur'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-slate-500 mt-6">
          © 2026 Senkron. Tüm hakları saklıdır. <br />
          <span className="font-medium text-slate-400 mt-1 inline-block">Geliştirici: Onurcan KAYA</span>
        </p>
      </div>
    </div>
  )
}

// ── Event Modal ────────────────────────────────────────────────
function EventModal({ open, onClose, initialDate, editEvent, categories, friends, userId }) {
  const [form, setForm] = useState({
    title: '', description: '', location: '',
    start_date: '', end_date: '', all_day: false,
    category_id: '', is_public: false, color: '',
  })
  const [invitees, setInvitees] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (!open) return
    if (editEvent) {
      setForm({
        title: editEvent.title || '',
        description: editEvent.description || '',
        location: editEvent.location || '',
        start_date: editEvent.start_date ? format(parseISO(editEvent.start_date), "yyyy-MM-dd'T'HH:mm") : '',
        end_date: editEvent.end_date ? format(parseISO(editEvent.end_date), "yyyy-MM-dd'T'HH:mm") : '',
        all_day: editEvent.all_day || false,
        category_id: editEvent.category_id || '',
        is_public: editEvent.is_public || false,
        color: editEvent.color || '',
      })
      setInvitees(editEvent.event_attendees?.map((a) => a.profiles) || [])
    } else {
      setForm((f) => ({
        ...f,
        title: '', description: '', location: '',
        start_date: initialDate ? format(initialDate, "yyyy-MM-dd'T'HH:mm") : '',
        end_date: initialDate ? format(addDays(initialDate, 0), "yyyy-MM-dd'T'HH:mm") : '',
        category_id: categories[0]?.id || '',
      }))
      setInvitees([])
    }
  }, [open, editEvent, initialDate, categories])

  const handleSearch = useCallback(async (q) => {
    if (q.length < 2) { setSearchResults([]); return }
    setSearching(true)
    const { data } = await profileHelpers.searchUsers(q, userId)
    setSearchResults(data || [])
    setSearching(false)
  }, [userId])

  useEffect(() => {
    const t = setTimeout(() => handleSearch(searchQuery), 300)
    return () => clearTimeout(t)
  }, [searchQuery, handleSearch])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return

    // Date validation to prevent "Invalid time value" crashes
    if (!form.start_date || isNaN(new Date(form.start_date).getTime())) {
      toast.error('Lütfen geçerli bir başlangıç tarihi girin.');
      return;
    }
    if (form.end_date && isNaN(new Date(form.end_date).getTime())) {
      toast.error('Lütfen geçerli bir bitiş tarihi girin.');
      return;
    }

    setLoading(true)
    try {
      if (!editEvent) {
        // Smart Conflict Detector
        const isConflict = useAppStore.getState().events.some(e =>
          e.start_date && (new Date(e.start_date).getTime() === new Date(form.start_date).getTime())
        )
        if (isConflict) {
          toast.info('Zaman Çakışması', 'Dikkat: Bu saat diliminde zaten planlanmış bir etkinliğiniz var!')
        }
      }

      const payload = {
        ...form,
        creator_id: userId,
        start_date: new Date(form.start_date).toISOString(),
        end_date: form.end_date ? new Date(form.end_date).toISOString() : null,
        category_id: form.category_id || null,
      }
      let eventId
      if (editEvent) {
        const { data, error } = await eventHelpers.updateEvent(editEvent.id, payload)
        if (error) throw error
        eventId = editEvent.id
        toast.success('Etkinlik güncellendi')
      } else {
        const { data, error } = await eventHelpers.createEvent(payload)
        if (error) throw error
        eventId = data.id
        const newEvent = { ...payload, id: data.id, event_attendees: [] }
        useAppStore.getState().addEvent(newEvent) // Instant state update
        toast.success('Etkinlik oluşturuldu')
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } }) // Zafer Efekti
      }
      if (invitees.length > 0) {
        await eventHelpers.inviteAttendees(eventId, invitees.map((i) => i.id), userId)
        // Bildirim oluştur
        await Promise.all(invitees.map((inv) =>
          notificationHelpers.createNotification({
            user_id: inv.id,
            type: 'event_invite',
            title: 'Etkinlik Daveti',
            body: `"${form.title}" etkinliğine davet edildiniz.`,
            data: { event_id: eventId, from_user_id: userId },
          })
        ))
      }
      onClose(true)
    } catch (err) {
      toast.error('Hata', err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleInvitee = (person) => {
    setInvitees((prev) =>
      prev.some((p) => p.id === person.id) ? prev.filter((p) => p.id !== person.id) : [...prev, person]
    )
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => onClose(false)}>
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
      <div className="relative bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            {editEvent ? 'Etkinliği Düzenle' : 'Yeni Etkinlik'}
          </h2>
          <button onClick={() => onClose(false)} className="text-slate-500 hover:text-slate-700 transition-colors">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Title */}
          <div>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Etkinlik başlığı" required
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900
                         placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition-colors font-medium" />
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Başlangıç</label>
              <DatePicker
                selected={form.start_date ? new Date(form.start_date) : null}
                onChange={(date) => setForm({ ...form, start_date: date ? format(date, "yyyy-MM-dd'T'HH:mm") : '' })}
                showTimeSelect
                timeFormat="HH:mm"
                timeIntervals={15}
                dateFormat="dd.MM.yyyy HH:mm"
                locale={tr}
                placeholderText="Tarih seçin"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 transition-colors"
              />
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Bitiş</label>
              <DatePicker
                selected={form.end_date ? new Date(form.end_date) : null}
                onChange={(date) => setForm({ ...form, end_date: date ? format(date, "yyyy-MM-dd'T'HH:mm") : '' })}
                showTimeSelect
                timeFormat="HH:mm"
                timeIntervals={15}
                dateFormat="dd.MM.yyyy HH:mm"
                locale={tr}
                placeholderText="Opsiyonel"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 transition-colors"
              />
            </div>
          </div>

          {/* Location & Category */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Konum</label>
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Konum ekle"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900
                           placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition-colors" />
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Kategori</label>
              <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900
                           focus:outline-none focus:border-sky-500 transition-colors">
                <option value="">Kategori seç</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Açıklama</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Etkinlik hakkında notlar..."
              rows={2}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs text-slate-900
                         placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition-colors resize-none" />
          </div>

          {/* Invite Friends */}
          <div>
            <label className="text-xs text-slate-500 mb-2 block">Arkadaş Davet Et</label>
            <div className="relative mb-2">
              <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="İsim veya kullanıcı adı ara..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-2 text-xs text-slate-900
                           placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition-colors" />
            </div>
            {searchResults.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg mb-2 overflow-hidden">
                {searchResults.map((person) => (
                  <button key={person.id} type="button" onClick={() => toggleInvitee(person)}
                    className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-100 transition-colors">
                    <div className="w-6 h-6 rounded-full bg-amber-900/40 flex items-center justify-center text-xs font-medium text-slate-700 shrink-0">
                      {person.full_name?.[0] || person.username?.[0] || '?'}
                    </div>
                    <span className="text-xs text-slate-700 flex-1 text-left">{person.full_name || person.username}</span>
                    {invitees.some((i) => i.id === person.id)
                      ? <Check size={12} className="text-emerald-400" />
                      : <Plus size={12} className="text-slate-500" />
                    }
                  </button>
                ))}
              </div>
            )}
            {invitees.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {invitees.map((inv) => (
                  <span key={inv.id} className="inline-flex items-center gap-1 bg-amber-950 border border-amber-900 text-amber-400 text-xs rounded-full px-2 py-0.5">
                    {inv.full_name || inv.username}
                    <button type="button" onClick={() => toggleInvitee(inv)}>
                      <X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Public toggle */}
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setForm({ ...form, is_public: !form.is_public })}
              className={cn('w-9 h-5 rounded-full transition-colors relative',
                form.is_public ? 'bg-sky-500' : 'bg-slate-200')}>
              <span className={cn('absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform',
                form.is_public ? 'translate-x-4' : 'translate-x-0.5')} />
            </button>
            <span className="text-xs text-slate-500">Herkese açık etkinlik</span>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => onClose(false)} disabled={loading}
              className="flex-1 border border-zinc-700 text-slate-500 hover:text-slate-800 text-sm font-medium py-2.5 rounded-lg transition-colors disabled:opacity-50">
              İptal
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white text-sm font-semibold py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {loading ? (editEvent ? 'Güncelleniyor...' : 'Oluşturuluyor...') : (editEvent ? 'Güncelle' : 'Oluştur')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Task Modal ─────────────────────────────────────────────────
function TaskModal({ open, onClose, editTask, categories, friends, userId }) {
  const [form, setForm] = useState({
    title: '', description: '', due_date: '',
    priority: 'medium', status: 'todo',
    category_id: '', assigned_to: '', location: ''
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    if (editTask) {
      setForm({
        title: editTask.title || '',
        description: editTask.description || '',
        due_date: editTask.due_date ? format(parseISO(editTask.due_date), "yyyy-MM-dd'T'HH:mm") : '',
        priority: editTask.priority || 'medium',
        status: editTask.status || 'todo',
        category_id: editTask.category_id || '',
        assigned_to: editTask.assigned_to || '',
        location: editTask.location || ''
      })
    } else {
      setForm({ title: '', description: '', due_date: '', priority: 'medium', status: 'todo', category_id: categories[0]?.id || '', assigned_to: '', location: '' })
    }
  }, [open, editTask, categories])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setLoading(true)
    try {
      const payload = {
        title: form.title,
        description: form.description,
        priority: form.priority,
        status: form.status,
        owner_id: userId,
        due_date: form.due_date ? new Date(form.due_date).toISOString() : null,
        category_id: form.category_id || null,
        assigned_to: form.assigned_to || null,
      }
      if (editTask) {
        const { error } = await taskHelpers.updateTask(editTask.id, payload)
        if (error) throw error
        toast.success('Görev güncellendi')
      } else {
        const { data, error } = await taskHelpers.createTask(payload)
        if (error) throw error
        const newTask = { ...payload, id: data.id, subtasks: [] }
        useAppStore.getState().addTask(newTask) // Instant state update
        toast.success('Görev oluşturuldu')
        if (form.assigned_to) {
          await notificationHelpers.createNotification({
            user_id: form.assigned_to,
            type: 'task_assigned',
            title: 'Görev Atandı',
            body: `"${form.title}" görevi sana atandı.`,
            data: { from_user_id: userId },
          })
        }
      }
      onClose(true)
    } catch (err) {
      toast.error('Hata', err.message)
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => onClose(false)}>
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
      <div className="relative bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">{editTask ? 'Görevi Düzenle' : 'Yeni Görev'}</h2>
          <button onClick={() => onClose(false)} className="text-slate-500 hover:text-slate-700"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Görev başlığı" required
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900
                       placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition-colors" />
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Açıklama..." rows={2}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-xs text-slate-900
                       placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition-colors resize-none" />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Son Tarih</label>
              <input type="datetime-local" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900
                           focus:outline-none focus:border-sky-500 transition-colors" />
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Öncelik</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900
                           focus:outline-none focus:border-sky-500 transition-colors">
                {Object.entries(PRIORITY_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Kategori</label>
              <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900
                           focus:outline-none focus:border-sky-500 transition-colors">
                <option value="">Kategori</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Ata</label>
              <select value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900
                           focus:outline-none focus:border-sky-500 transition-colors">
                <option value="">Kendim</option>
                {friends.map((f) => (
                  <option key={f.id} value={f.id}>{f.full_name || f.username}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-xs text-slate-500 mb-1 flex items-center justify-between">
                <span>Konum Tetikleyicisi (Geo-Fencing)</span>
                <button type="button" onClick={() => {
                  if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition((pos) => {
                      setForm(prev => ({ ...prev, location: `${pos.coords.latitude},${pos.coords.longitude}` }))
                      toast.success('Konum başarıyla alındı')
                    }, () => toast.error('Konum izni reddedildi'))
                  }
                }} className="text-[10px] text-sky-600 font-bold hover:underline focus:outline-none">
                  Mevcut Konumumu Al
                </button>
              </label>
              <div className="relative flex items-center">
                <MapPin size={14} className="text-slate-400 absolute left-3" />
                <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Enlem, Boylam (Örn: 41.0082, 28.9784)"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-sky-500 transition-colors" />
              </div>
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => onClose(false)}
              className="flex-1 border border-zinc-700 text-slate-500 text-sm font-medium py-2.5 rounded-lg hover:text-slate-800 transition-colors">
              İptal
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 bg-sky-500 hover:bg-amber-9500 disabled:bg-slate-200 text-white text-sm font-semibold py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {editTask ? 'Güncelle' : 'Oluştur'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Calendar Grid ──────────────────────────────────────────────
function CalendarGrid({ currentDate, events, categories, onDayClick, onEventClick }) {
  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
  const DAY_NAMES = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
  const days = []
  let day = calStart
  while (day <= calEnd) { days.push(day); day = addDays(day, 1) }

  const getEventsForDay = (d) =>
    events.filter((e) => isSameDay(parseISO(e.start_date), d))

  const getCategoryColor = (event) => {
    const cat = categories.find((c) => c.id === event.category_id)
    return cat?.color || '#64748b'
  }

  return (
    <div className="flex flex-col h-full">
      {/* Day headers */}
      <div className="grid grid-cols-7 border-b border-slate-200">
        {DAY_NAMES.map((d) => (
          <div key={d} className="text-center text-xs font-medium text-slate-500 py-3">{d}</div>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 flex-1" style={{ gridTemplateRows: `repeat(${days.length / 7}, 1fr)` }}>
        {days.map((d, i) => {
          const dayEvents = getEventsForDay(d)
          const isCurrentMonth = isSameMonth(d, currentDate)
          const _isToday = isToday(d)
          return (
            <div key={i}
              onClick={() => onDayClick(d)}
              className={cn(
                'min-h-[100px] border-r border-b border-slate-200/60 p-1.5 cursor-pointer transition-colors group',
                'hover:bg-amber-950/50',
                !isCurrentMonth && 'opacity-30',
              )}>
              <div className="flex items-center justify-between mb-1">
                <span className={cn(
                  'w-7 h-7 flex items-center justify-center text-xs font-bold rounded-full transition-all',
                  _isToday ? 'bg-sky-500 text-white shadow-md shadow-zinc-950/80' : 'text-slate-500 group-hover:bg-slate-200/50 group-hover:text-slate-900'
                )}>{format(d, 'd')}</span>
                <Plus size={14} className="text-indigo-400 opacity-0 group-hover:opacity-100 transition-all hover:scale-110" />
              </div>
              <div className="space-y-0.5">
                {dayEvents.slice(0, 3).map((event) => (
                  <div key={event.id}
                    onClick={(e) => { e.stopPropagation(); onEventClick(event) }}
                    className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs truncate cursor-pointer transition-all hover:scale-[1.02] shadow-sm"
                    style={{ backgroundColor: getCategoryColor(event), color: '#fff' }}>
                    <span className="truncate font-semibold drop-shadow-sm">{event.title}</span>
                  </div>
                ))}
                {dayEvents.length > 3 && (
                  <div className="text-xs text-slate-500 px-1">+{dayEvents.length - 3} daha</div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Week View ──────────────────────────────────────────────────
function WeekView({ currentDate, events, categories, onEventClick, onSlotClick }) {
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 })
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const hours = Array.from({ length: 24 }, (_, i) => i)

  const getEventsForDayHour = (d, h) =>
    events.filter((e) => {
      const start = parseISO(e.start_date)
      return isSameDay(start, d) && start.getHours() === h
    })

  const getCategoryColor = (event) => {
    const cat = categories.find((c) => c.id === event.category_id)
    return cat?.color || '#64748b'
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="grid grid-cols-8 border-b border-slate-200 shrink-0">
        <div className="py-3" />
        {weekDays.map((d, i) => (
          <div key={i} className="text-center py-3 border-l border-slate-200/60">
            <div className="text-xs text-slate-500 font-bold mb-1">
              {format(d, 'EEE', { locale: tr }).toUpperCase()}
            </div>
            <div className={cn(
              'text-sm font-extrabold mx-auto w-8 h-8 flex items-center justify-center rounded-full transition-all',
              isToday(d) ? 'bg-sky-500 text-white shadow-md shadow-zinc-950/80' : 'text-slate-700 hover:bg-slate-200/50'
            )}>{format(d, 'd')}</div>
          </div>
        ))}
      </div>

      {/* Time grid */}
      <div className="flex-1 overflow-y-auto">
        <div className="relative">
          {hours.map((h) => (
            <div key={h} className="grid grid-cols-8" style={{ height: '60px' }}>
              <div className="text-right pr-3 text-xs text-slate-500 pt-1 border-r border-slate-200/60">
                {h === 0 ? '' : `${String(h).padStart(2, '0')}:00`}
              </div>
              {weekDays.map((d, di) => {
                const slotEvents = getEventsForDayHour(d, h)
                return (
                  <div key={di}
                    onClick={() => { const dt = new Date(d); dt.setHours(h); onSlotClick(dt) }}
                    className="border-l border-b border-slate-200/60 relative group cursor-pointer hover:bg-slate-50 transition-colors">
                    {slotEvents.map((event) => (
                      <div key={event.id}
                        onClick={(e) => { e.stopPropagation(); onEventClick(event) }}
                        className="absolute inset-x-0 mx-0.5 rounded text-xs px-1 py-0.5 truncate font-medium z-10 cursor-pointer hover:opacity-80"
                        style={{ backgroundColor: getCategoryColor(event) + '33', borderLeft: `2px solid ${getCategoryColor(event)}`, color: getCategoryColor(event) }}>
                        {event.title}
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Notification Panel ─────────────────────────────────────────
function NotificationPanel({ open, onClose, notifications, onMarkRead, onMarkAllRead }) {
  if (!open) return null

  const typeIcon = (type) => {
    if (type === 'event_invite') return <CalendarDays size={12} className="text-sky-600" />
    if (type === 'task_assigned') return <CheckSquare size={12} className="text-sky-400" />
    if (type === 'rsvp_update') return <Users size={12} className="text-emerald-400" />
    return <Bell size={12} className="text-slate-500" />
  }

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute top-12 right-0 z-50 w-80 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <span className="text-sm font-semibold text-slate-900">Bildirimler</span>
          <button onClick={onMarkAllRead} className="text-xs text-sky-600 hover:text-sky-600 transition-colors">
            Tümünü okundu say
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-zinc-800/60">
          {notifications.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-500">Bildirim yok</div>
          ) : (
            notifications.map((n) => (
              <div key={n.id}
                onClick={() => onMarkRead(n.id)}
                className={cn('flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-slate-50 transition-colors',
                  !n.is_read && 'bg-amber-950')}>
                <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                  {typeIcon(n.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-800">{n.title}</p>
                  {n.body && <p className="text-xs text-slate-500 mt-0.5 truncate">{n.body}</p>}
                  <p className="text-xs text-slate-500 mt-1">
                    {format(parseISO(n.created_at), 'dd MMM HH:mm', { locale: tr })}
                  </p>
                </div>
                {!n.is_read && <div className="w-2 h-2 rounded-full bg-sky-500 shrink-0 mt-1" />}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  )
}

// ── Event Detail Panel ─────────────────────────────────────────
function EventDetailPanel({ event, categories, onClose, onEdit, onDelete, currentUserId, onRSVP }) {
  if (!event) return null
  const cat = categories.find((c) => c.id === event.category_id)
  const myAttendance = event.event_attendees?.find((a) => a.user_id === currentUserId)
  const isCreator = event.creator_id === currentUserId

  const shareText = `📅 *${event.title}*\n` +
    `🕒 ${format(parseISO(event.start_date), 'dd MMM yyyy, HH:mm', { locale: tr })}\n` +
    (event.location ? `📍 ${event.location}\n` : '') +
    (event.description ? `\n${event.description}` : '')

  const handleWhatsAppShare = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      onClick={onClose}>
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
      <div className="relative bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl"
        onClick={(e) => e.stopPropagation()}>
        {/* Header bar with category color */}
        <div className="h-1.5 rounded-t-2xl" style={{ backgroundColor: cat?.color || '#64748b' }} />
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              {cat && (
                <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full mb-2"
                  style={{ backgroundColor: cat.color + '22', color: cat.color }}>
                  {cat.name}
                </span>
              )}
              <h3 className="text-lg font-semibold text-slate-900">{event.title}</h3>
            </div>
            <div className="flex items-center gap-1 ml-2">
              <button onClick={handleWhatsAppShare} title="WhatsApp'ta Paylaş" className="p-1.5 text-slate-500 hover:text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors">
                <MessageCircle size={14} />
              </button>
              {isCreator && (
                <>
                  <button onClick={() => onEdit(event)} className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => onDelete(event.id)} className="p-1.5 text-slate-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors">
                    <Trash2 size={14} />
                  </button>
                </>
              )}
              <button onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Clock size={13} className="shrink-0" />
              <span>{format(parseISO(event.start_date), 'dd MMM yyyy, HH:mm', { locale: tr })}</span>
              {event.end_date && <><ArrowRight size={10} /><span>{format(parseISO(event.end_date), 'HH:mm')}</span></>}
            </div>
            {event.location && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <MapPin size={13} className="shrink-0" /><span>{event.location}</span>
              </div>
            )}
            {event.description && (
              <p className="text-sm text-slate-500 mt-2">{event.description}</p>
            )}
          </div>

          {/* Attendees */}
          {event.event_attendees?.length > 0 && (
            <div className="border-t border-slate-200 pt-4 mb-4">
              <p className="text-xs font-medium text-slate-500 mb-2">Katılımcılar ({event.event_attendees.length})</p>
              <div className="flex flex-wrap gap-2">
                {event.event_attendees.map((a) => {
                  const rsvp = RSVP_MAP[a.rsvp_status]
                  return (
                    <div key={a.id} className="flex items-center gap-1.5 bg-slate-100 rounded-full px-2.5 py-1">
                      <div className="w-4 h-4 rounded-full bg-amber-900/40 flex items-center justify-center text-xs shrink-0">
                        {a.profiles?.full_name?.[0] || a.profiles?.username?.[0] || '?'}
                      </div>
                      <span className="text-xs text-slate-700">{a.profiles?.full_name || a.profiles?.username}</span>
                      <rsvp.icon size={10} className={rsvp.color} />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* RSVP buttons for invitees */}
          {myAttendance && !isCreator && (
            <div className="border-t border-slate-200 pt-4">
              <p className="text-xs font-medium text-slate-500 mb-2">Katılım durumun</p>
              <div className="flex gap-2">
                {[['accepted', 'Katılacağım', 'emerald'], ['maybe', 'Belirsiz', 'amber'], ['declined', 'Katılamam', 'red']].map(([status, label, color]) => (
                  <button key={status}
                    onClick={() => onRSVP(event.id, status)}
                    className={cn(
                      'flex-1 text-xs font-medium py-2 rounded-lg border transition-colors',
                      myAttendance.rsvp_status === status
                        ? `border-${color}-500 bg-${color}-950/30 text-${color}-400`
                        : 'border-zinc-700 text-slate-500 hover:border-slate-400 hover:text-slate-700'
                    )}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Task Item ──────────────────────────────────────────────────
function TaskItem({ task, categories, onToggle, onEdit, onDelete, friends }) {
  const cat = categories.find((c) => c.id === task.category_id)
  const priority = PRIORITY_MAP[task.priority]
  const status = STATUS_MAP[task.status]
  const StatusIcon = status.icon
  const isDone = task.status === 'done'

  const assignee = task.assigned_to ? friends.find(f => f.id === task.assigned_to) : null

  // Local state for subtasks (assuming backend integration later; subtasks stored in task.subtasks JSON array)
  const [subtasks, setSubtasks] = useState(task.subtasks || [])
  const [expanded, setExpanded] = useState(false)
  const [newSubtask, setNewSubtask] = useState('')

  const handleAddSubtask = async (e) => {
    e.preventDefault()
    if (!newSubtask.trim()) return
    const updated = [...subtasks, { id: Date.now().toString(), title: newSubtask.trim(), done: false }]
    setSubtasks(updated)
    setNewSubtask('')
    // Fire subtask update to DB
    const { error } = await taskHelpers.updateTask(task.id, { subtasks: updated })
    if (error) toast.error('Alt görev kaydedilemedi')
  }

  const handleToggleSubtask = async (id) => {
    const updated = subtasks.map(st => st.id === id ? { ...st, done: !st.done } : st)
    setSubtasks(updated)
    const { error } = await taskHelpers.updateTask(task.id, { subtasks: updated })
    if (error) toast.error('Alt görev güncellenemedi')
  }

  const handleDeleteSubtask = async (id) => {
    const updated = subtasks.filter(st => st.id !== id)
    setSubtasks(updated)
    const { error } = await taskHelpers.updateTask(task.id, { subtasks: updated })
    if (error) toast.error('Alt görev silinemedi')
  }

  const completedCount = subtasks.filter(st => st.done).length
  const totalCount = subtasks.length
  const progress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100)

  return (
    <div className={cn(
      'group flex flex-col p-4 bg-white border rounded-2xl transition-all card-hover',
      isDone ? 'border-slate-200/60 opacity-50' : 'border-slate-200 hover:shadow-md hover:shadow-zinc-950'
    )}>
      <div className="flex items-start gap-3">
        <button onClick={() => onToggle(task)}
          className={cn('mt-0.5 shrink-0 transition-colors', status.color)}>
          <StatusIcon size={16} className={isDone ? '' : task.status === 'in_progress' ? 'animate-spin' : ''} />
        </button>
        <div className="flex-1 min-w-0">
          <p className={cn('text-sm font-medium flex items-center gap-2', isDone ? 'line-through text-slate-500' : 'text-slate-800')}>
            {task.title}
          </p>
          {task.description && (
            <p className="text-xs text-slate-500 mt-0.5 truncate">{task.description}</p>
          )}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {cat && (
              <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold tracking-wider"
                style={{ backgroundColor: 'transparent', border: `1px solid ${cat.color}`, color: cat.color }}>
                <Tag size={10} /> {cat.name}
              </span>
            )}
            <span className={cn('flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider', priority.bg, priority.color)}>
              {task.priority === 'urgent' && <AlertCircle size={10} />}
              {priority.label}
            </span>
            {task.due_date && (
              <span className="flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-full">
                <Clock size={10} />
                {format(parseISO(task.due_date), 'dd MMM', { locale: tr })}
              </span>
            )}
            {assignee && (
              <div title={`Atanan: ${assignee.full_name || assignee.username}`} className="w-5 h-5 rounded-full bg-sky-500 flex items-center justify-center text-[9px] font-bold text-white ml-auto border border-zinc-900 shadow-sm shrink-0">
                {assignee.full_name?.[0] || assignee.username?.[0]}
              </div>
            )}
            {!assignee && subtasks.length > 0 && (
              <div className="ml-auto" />
            )}
          </div>

          {subtasks.length > 0 && (
            <div className="mt-2.5 w-full">
              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1">
                <span>ALT GÖREVLER ({completedCount}/{totalCount})</span>
                <button onClick={() => setExpanded(!expanded)} className="hover:text-sky-600 flex items-center gap-1">
                  {expanded ? 'Kapat' : 'Göster'} <ChevronDown size={10} className={cn('transition-transform', expanded && 'rotate-180')} />
                </button>
              </div>
              <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-sky-500 transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {subtasks.length === 0 && !expanded && (
            <button onClick={() => setExpanded(true)} title="Alt Görev Ekle" className="p-1 text-slate-500 hover:text-amber-400 rounded transition-colors">
              <Plus size={12} />
            </button>
          )}
          <button onClick={() => useAppStore.getState().setFocusTask(task)} title="Senkron Focus'u Başlat" className="p-1 text-sky-500 hover:text-sky-600 rounded transition-colors">
            <Play size={12} />
          </button>
          <button onClick={() => onEdit(task)} className="p-1 text-slate-500 hover:text-slate-700 rounded transition-colors">
            <Edit2 size={12} />
          </button>
          <button onClick={() => onDelete(task.id)} className="p-1 text-slate-500 hover:text-red-500 rounded transition-colors">
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-slate-200/60 pl-7">
          <div className="space-y-1">
            {subtasks.map(st => (
              <div key={st.id} className="flex items-center gap-2 group/st">
                <button onClick={() => handleToggleSubtask(st.id)} className={cn('shrink-0 text-slate-500 hover:text-sky-600 transition-colors', st.done && 'text-emerald-500 hover:text-emerald-400')}>
                  <CheckSquare size={14} className={st.done ? 'opacity-100' : 'opacity-40'} />
                </button>
                <span className={cn('text-xs flex-1', st.done ? 'line-through text-slate-400' : 'text-slate-500')}>{st.title}</span>
                <button onClick={() => handleDeleteSubtask(st.id)} className="opacity-0 group-hover/st:opacity-100 text-slate-400 hover:text-red-500 p-0.5 rounded transition-all">
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddSubtask} className="mt-2 relative">
            <input value={newSubtask} onChange={(e) => setNewSubtask(e.target.value)} placeholder="Alt görev ekle..." className="w-full bg-slate-50/50 border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-sky-500/50 focus:ring-1 focus:ring-sky-500/50 transition-all" />
          </form>
        </div>
      )}
    </div>
  )
}

// ── Task List ──────────────────────────────────────────────────
function TaskList({ tasks, categories, onToggle, onEdit, onDelete, filter, friends }) {
  const filtered = tasks.filter((t) => {
    if (filter === 'all') return true
    return t.status === filter
  })

  if (filtered.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
          <CheckSquare size={20} className="text-slate-500" />
        </div>
        <p className="text-sm font-medium text-slate-500">Görev yok</p>
        <p className="text-xs text-slate-500 mt-1">Yeni bir görev ekle</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {filtered.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          categories={categories}
          onToggle={onToggle}
          onEdit={onEdit}
          onDelete={onDelete}
          friends={friends || []}
        />
      ))}
    </div>
  )
}

// ── Main App ───────────────────────────────────────────────────
export default function App() {
  const store = useAppStore()
  const {
    user, profile, session, setUser, setProfile, setSession, clearAuth,
    currentView, setCurrentView,
    currentDate, setCurrentDate,
    events, setEvents, addEvent, updateEvent: storeUpdateEvent, removeEvent,
    tasks, setTasks, addTask, updateTask: storeUpdateTask, removeTask,
    categories, setCategories,
    notifications, setNotifications, addNotification, markNotificationRead, clearAllNotifications,
    friends, setFriends,
    sidebarOpen, setSidebarOpen,
    selectedDay, setSelectedDay,
    eventModalOpen, editingEvent, openEventModal, closeEventModal,
    taskModalOpen, editingTask, openTaskModal, closeTaskModal,
    taskFilter, setTaskFilter, focusTask,
  } = store

  const [loading, setLoading] = useState(true)
  const [activePage, setActivePage] = useState('today')  // 'today' | 'calendar' | 'tasks' | 'friends'
  const [notifOpen, setNotifOpen] = useState(false)
  const [detailEvent, setDetailEvent] = useState(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [quickAddText, setQuickAddText] = useState('')
  const [fabOpen, setFabOpen] = useState(false)
  const realtimeRefs = useRef([])

  const currentDateObj = typeof currentDate === 'string' ? parseISO(currentDate) : currentDate

  // ── Auth init ──
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSession(session)
        setUser(session.user)
        loadInitialData(session.user.id)
      } else {
        setLoading(false)
      }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        setSession(session); setUser(session.user)
        loadInitialData(session.user.id)
      } else if (event === 'SIGNED_OUT') {
        clearAuth(); setLoading(false)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  // ── Realtime subscriptions ──
  useEffect(() => {
    if (!user) return
    const notifSub = realtimeHelpers.subscribeToNotifications(user.id, (payload) => {
      if (payload.eventType === 'INSERT') {
        addNotification(payload.new)
        toast.info(payload.new.title, payload.new.body)
      }
    })
    const taskSub = realtimeHelpers.subscribeToTasks(user.id, (payload) => {
      if (payload.eventType === 'INSERT') addTask(payload.new)
      else if (payload.eventType === 'UPDATE') storeUpdateTask(payload.new.id, payload.new)
      else if (payload.eventType === 'DELETE') removeTask(payload.old.id)
    })
    realtimeRefs.current = [notifSub, taskSub]
    return () => realtimeRefs.current.forEach((sub) => realtimeHelpers.unsubscribe(sub))
  }, [user])

  // ── Global Shortcuts ──
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+K veya Cmd+K
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setQuickAddOpen((prev) => !prev)
      }
      if (e.key === 'Escape') setQuickAddOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // ── Geo-Fencing Watcher ──
  useEffect(() => {
    if (!user || !navigator.geolocation || typeof window === 'undefined' || !window.Notification) return

    if (Notification.permission === 'default') {
      Notification.requestPermission()
    }

    const notifiedTaskIds = new Set()

    const watchId = navigator.geolocation.watchPosition((pos) => {
      const { latitude, longitude } = pos.coords
      tasks.forEach(task => {
        if (task.status !== 'done' && task.location) {
          const [tLat, tLng] = task.location.split(',').map(n => Number(n.trim()))
          if (tLat && tLng) {
            const distance = getDistance(latitude, longitude, tLat, tLng)
            if (distance < 200 && !notifiedTaskIds.has(task.id)) {
              notifiedTaskIds.add(task.id)
              if (Notification.permission === 'granted') {
                new Notification('Senkron - Görev Yakınında!', {
                  body: `📍 ${task.title} görevine yaklaştınız. (${Math.round(distance)}m)`
                })
              } else {
                toast.info('Görev Yakınında!', `${task.title} noktasına yaklaştınız.`)
              }
            }
          }
        }
      })
    }, (err) => console.log('Geo-fencing err:', err), { enableHighAccuracy: true })

    return () => navigator.geolocation.clearWatch(watchId)
  }, [user, tasks])

  // ── Smart Event Reminder ──
  useEffect(() => {
    if (!user || events.length === 0) return
    const notifiedEventIds = new Set()

    const interval = setInterval(() => {
      const now = new Date()
      events.forEach(event => {
        if (!event.start_date) return
        const startTime = new Date(event.start_date)
        const diffMs = startTime.getTime() - now.getTime()
        const diffMins = Math.round(diffMs / 60000)

        // 15 dk kala haber ver
        if (diffMins > 0 && diffMins <= 15 && !notifiedEventIds.has(event.id)) {
          notifiedEventIds.add(event.id)
          toast.info('Yaklaşan Etkinlik ⏰', `"${event.title}" etkinlik vaktine ${diffMins} dakika kaldı!`)
          if (typeof window !== 'undefined' && window.Notification && Notification.permission === 'granted') {
            new Notification('Senkron - Etkinlik Alarmı', { body: `"${event.title}" 15 dakika içinde başlıyor.` })
          }
        }
      })
    }, 60000) // Check every 60 seconds

    return () => clearInterval(interval)
  }, [user, events])

  // ── Smart NLP Parser ──
  const parseNLPTask = (text) => {
    let title = text.trim()
    let priority = 'medium'
    let due_date = new Date()

    const lowerText = text.toLowerCase()

    // Priority Parsing
    if (lowerText.includes('acil') || lowerText.includes('hemen')) {
      priority = 'urgent'
    } else if (lowerText.includes('önemli')) {
      priority = 'high'
    }

    // Date/Day Parsing
    if (lowerText.includes('yarın')) {
      due_date = addDays(due_date, 1)
    } else if (lowerText.includes('haftaya')) {
      due_date = addDays(due_date, 7)
    } else if (!lowerText.includes('bugün')) {
      const days = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi']
      for (let i = 0; i < days.length; i++) {
        if (lowerText.includes(days[i])) {
          let currentDay = getDay(due_date)
          let daysToAdd = (i + 7 - currentDay) % 7
          if (daysToAdd === 0) daysToAdd = 7
          due_date = addDays(due_date, daysToAdd)
          break
        }
      }
    }

    // Time Parsing (saat 14:00 or 14.30)
    const timeMatch = lowerText.match(/saat\s+(\d{1,2})[:.]?(\d{2})?/)
    if (timeMatch) {
      due_date.setHours(parseInt(timeMatch[1], 10))
      due_date.setMinutes(timeMatch[2] ? parseInt(timeMatch[2], 10) : 0)
    } else {
      due_date.setHours(23, 59, 0)
    }

    return {
      title,
      priority,
      due_date: due_date.toISOString(),
      status: 'todo'
    }
  }

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault()
    if (!quickAddText.trim() || !user) return

    const parsedData = parseNLPTask(quickAddText)
    const payload = {
      ...parsedData,
      owner_id: user.id
    }

    const { data, error } = await taskHelpers.createTask(payload)
    if (error) { toast.error('Görev eklenemedi'); return }
    addTask(data)
    toast.success('Akıllı Görev Eklendi', parsedData.title)
    setQuickAddText('')
    setQuickAddOpen(false)
  }

  const loadInitialData = async (uid) => {
    setLoading(true)
    try {
      const [profileRes, catRes, notifRes, friendsRes] = await Promise.all([
        profileHelpers.getProfile(uid),
        categoryHelpers.getAll(uid),
        notificationHelpers.getUnread(uid),
        profileHelpers.getFriends(uid),
      ])
      if (profileRes.data) setProfile(profileRes.data)
      if (catRes.data) setCategories(catRes.data)
      if (notifRes.data) setNotifications(notifRes.data)
      if (friendsRes.data) {
        const friendList = friendsRes.data.map((f) =>
          f.requester_id === uid ? f.addressee : f.requester
        )
        setFriends(friendList)
      }
      await loadMonthEvents(uid, currentDateObj)
      await loadTasks(uid)
    } catch (err) {
      toast.error('Veri yüklenemedi', err.message)
    } finally {
      setLoading(false)
    }
  }

  const loadMonthEvents = async (uid, date) => {
    const { data, error } = await eventHelpers.getMonthEvents(uid, date.getFullYear(), date.getMonth())
    if (error) { toast.error('Etkinlikler yüklenemedi'); return }
    setEvents(data || [])
  }

  const loadTasks = async (uid) => {
    const { data, error } = await taskHelpers.getUserTasks(uid)
    if (error) { toast.error('Görevler yüklenemedi'); return }
    setTasks(data || [])
  }

  const handleMonthChange = (direction) => {
    const newDate = direction === 'next' ? addMonths(currentDateObj, 1) : subMonths(currentDateObj, 1)
    setCurrentDate(newDate.toISOString())
    if (user) loadMonthEvents(user.id, newDate)
  }

  const handleWeekChange = (direction) => {
    const newDate = direction === 'next' ? addWeeks(currentDateObj, 1) : subWeeks(currentDateObj, 1)
    setCurrentDate(newDate.toISOString())
  }

  const handleDayClick = (day) => {
    setSelectedDay(day.toISOString())
    openEventModal()
  }

  const handleEventModalClose = (refresh) => {
    closeEventModal()
    if (refresh && user) {
      loadMonthEvents(user.id, currentDateObj)
    }
  }

  const handleTaskModalClose = (refresh) => {
    closeTaskModal()
    if (refresh && user) loadTasks(user.id)
  }

  const handleDeleteEvent = async (id) => {
    const { error } = await eventHelpers.deleteEvent(id)
    if (error) { toast.error('Silinemedi', error.message); return }
    removeEvent(id)
    setDetailEvent(null)
    toast.success('Etkinlik silindi')
  }

  const handleToggleTask = async (task) => {
    const nextStatus = task.status === 'done' ? 'todo' : task.status === 'todo' ? 'in_progress' : 'done'
    const { error } = await taskHelpers.updateTask(task.id, { status: nextStatus })
    if (error) { toast.error('Güncellenemedi'); return }
    storeUpdateTask(task.id, { status: nextStatus })
  }

  const handleTaskStatusUpdate = async (task, nextStatus) => {
    if (task.status === nextStatus) return
    const { error } = await taskHelpers.updateTask(task.id, { status: nextStatus })
    if (error) { toast.error('Durum güncellenemedi'); return }
    storeUpdateTask(task.id, { status: nextStatus })
  }

  const handleDeleteTask = async (id) => {
    const { error } = await taskHelpers.deleteTask(id)
    if (error) { toast.error('Silinemedi'); return }
    removeTask(id)
    toast.success('Görev silindi')
  }

  const handleFocusFinish = async (task, timeSpentSeconds) => {
    const mins = Math.round(timeSpentSeconds / 60)
    if (mins > 0) {
      toast.success('Odaklanma Tamamlandı', `${mins} dakika odaklanıldı!`)
      const newDesc = task.description ? `${task.description}\n[Odaklanıldı: ${mins} dk]` : `[Odaklanıldı: ${mins} dk]`
      await taskHelpers.updateTask(task.id, { description: newDesc })
      storeUpdateTask(task.id, { description: newDesc })
    }
    useAppStore.getState().setFocusTask(null)
  }

  const handleRSVP = async (eventId, status) => {
    if (!user) return
    const { error } = await eventHelpers.updateRSVP(eventId, user.id, status)
    if (error) { toast.error('RSVP güncellenemedi'); return }
    storeUpdateEvent(eventId, {
      event_attendees: events.find((e) => e.id === eventId)?.event_attendees?.map((a) =>
        a.user_id === user.id ? { ...a, rsvp_status: status } : a
      ) || []
    })
    setDetailEvent((prev) => prev ? {
      ...prev,
      event_attendees: prev.event_attendees?.map((a) =>
        a.user_id === user.id ? { ...a, rsvp_status: status } : a
      )
    } : null)
    toast.success(`RSVP güncellendi: ${RSVP_MAP[status].label}`)
  }

  const handleSignOut = async () => {
    await authHelpers.signOut()
  }

  const friendsForSelect = friends.map((f) => ({ id: f.id, full_name: f.full_name, username: f.username }))

  // ── Render: Loading ──
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-pulse shadow-lg shadow-zinc-950/50"
            style={{ background: '#f59e0b' }}>
            <CalendarDays size={26} className="text-white" />
          </div>
          <p className="text-sm font-medium text-slate-500">Yükleniyor…</p>
          <div className="mt-3 w-32 h-1 rounded-full bg-slate-200 mx-auto overflow-hidden">
            <div className="h-full w-1/2 rounded-full animate-pulse" style={{ background: 'linear-gradient(90deg, #667eea, #764ba2)' }} />
          </div>
        </div>
      </div>
    )
  }

  // ── Render: Auth ──
  if (!user) {
    return (
      <>
        <AuthPage onAuth={(u, s) => { setUser(u); setSession(s); loadInitialData(u.id) }} />
        <ToastContainer />
      </>
    )
  }

  // ── Render: Main App ──
  const unreadCount = notifications.filter((n) => !n.is_read).length

  const navItems = [
    { id: 'today', label: 'Bugün (Komuta Merkezi)', icon: LayoutGrid },
    { id: 'calendar', label: 'Takvim (Zaman Çizelgesi)', icon: Calendar },
    { id: 'kanban', label: 'İş İstasyonu', icon: KanbanSquare },
    { id: 'friends', label: 'Ağım / Ekip', icon: Users },
    { id: 'metrics', label: 'Arşiv / Metrikler', icon: BarChart2 },
  ]

  if (focusTask) {
    return <FocusMode task={focusTask} onFinish={handleFocusFinish} onToggleSubtask={() => { }} />
  }

  return (
    <div className="h-screen w-full overflow-x-hidden bg-slate-100 flex relative" style={{ fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif" }}>
      {/* ── Mobile Overlay ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-20 md:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside className={cn(
        'flex flex-col shrink-0 bg-white border-r border-slate-200/80 transition-all duration-300 z-30 shadow-xl md:shadow-sm md:relative',
        sidebarOpen ? 'w-64 translate-x-0' : '-translate-x-full md:translate-x-0 md:w-16',
        'fixed inset-y-0 left-0 h-full'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-5 border-b border-slate-200/60">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-md shadow-zinc-950/50"
            style={{ background: '#f59e0b' }}>
            <CalendarDays size={18} className="text-white" />
          </div>
          {sidebarOpen && <span className="text-lg font-extrabold text-slate-800 tracking-tight">Senkron</span>}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-4 space-y-1">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActivePage(id)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all',
                activePage === id
                  ? 'bg-sky-100 text-sky-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
              )}>
              <Icon size={18} className={cn('shrink-0', activePage === id ? 'text-sky-600' : '')} />
              {sidebarOpen && <span>{label}</span>}
            </button>
          ))}
        </nav>

        {/* Categories legend */}
        {sidebarOpen && (
          <div className="px-4 pb-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Kategoriler</p>
            <div className="space-y-1.5">
              {categories.map((cat) => (
                <div key={cat.id} className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                  <span className="text-xs text-slate-500 truncate">{cat.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* User footer */}
        <div className="border-t border-slate-200/60 p-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0 shadow-sm"
              style={{ background: '#f59e0b' }}>
              {profile?.full_name?.[0] || profile?.username?.[0] || user.email?.[0]?.toUpperCase()}
            </div>
            {sidebarOpen && (
              <>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-700 truncate">{profile?.full_name || profile?.username}</p>
                  <p className="text-xs text-slate-500 truncate">{user.email}</p>
                </div>
                <button onClick={handleSignOut} className="text-slate-500 hover:text-slate-500 transition-colors">
                  <LogOut size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-x-hidden overflow-y-auto transition-all bg-slate-100 relative">
        {/* Header */}
        <header className="flex items-center gap-3 px-6 py-4 border-b border-slate-200/60 bg-white/80 backdrop-blur-md sticky top-0 z-20">
          <button onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-slate-500 hover:text-slate-700 transition-colors p-1 rounded-lg hover:bg-slate-100">
            <Menu size={18} />
          </button>

          {/* Title & nav */}
          <div className="flex items-center gap-3 flex-1">
            {activePage === 'calendar' && (
              <>
                <button onClick={() => handleMonthChange('prev')} className="text-slate-500 hover:text-slate-700 transition-colors p-1 rounded-lg hover:bg-slate-100">
                  <ChevronLeft size={16} />
                </button>
                <h1 className="text-base font-semibold text-slate-900 min-w-[140px] text-center">
                  {format(currentDateObj, 'MMMM yyyy', { locale: tr })}
                </h1>
                <button onClick={() => handleMonthChange('next')} className="text-slate-500 hover:text-slate-700 transition-colors p-1 rounded-lg hover:bg-slate-100">
                  <ChevronRight size={16} />
                </button>
                <button onClick={() => { setCurrentDate(new Date().toISOString()); if (user) loadMonthEvents(user.id, new Date()) }}
                  className="text-xs text-slate-500 hover:text-sky-600 border border-slate-200 hover:border-sky-300/50 rounded-lg px-2 py-1 transition-colors ml-1">
                  Bugün
                </button>
                {/* View toggle */}
                <div className="flex items-center gap-1 bg-white rounded-lg p-0.5 ml-2">
                  {[['month', LayoutGrid], ['week', CalendarDays]].map(([v, Icon]) => (
                    <button key={v} onClick={() => setCurrentView(v)}
                      className={cn('p-1.5 rounded-md transition-colors',
                        currentView === v ? 'bg-slate-200 text-slate-800' : 'text-slate-500 hover:text-slate-500')}>
                      <Icon size={14} />
                    </button>
                  ))}
                </div>
              </>
            )}
            {activePage === 'today' && <h1 className="text-base font-semibold text-slate-900">Bugün / Özet</h1>}
            {activePage === 'kanban' && <h1 className="text-base font-semibold text-slate-900">İş İstasyonu</h1>}
            {activePage === 'metrics' && <h1 className="text-base font-semibold text-slate-900">Arşiv / Metrikler</h1>}
            {activePage === 'friends' && <h1 className="text-base font-semibold text-slate-900">Arkadaşlar</h1>}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* Notification bell */}
            <div className="relative">
              <button onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-sm"
                    style={{ background: '#f59e0b' }}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              <NotificationPanel
                open={notifOpen}
                onClose={() => setNotifOpen(false)}
                notifications={notifications}
                onMarkRead={(id) => { markNotificationRead(id); notificationHelpers.markAsRead(id) }}
                onMarkAllRead={() => { clearAllNotifications(); notificationHelpers.markAllAsRead(user.id) }}
              />
            </div>

            {/* Add buttons */}
            {activePage === 'calendar' && (
              <button onClick={() => openEventModal()}
                className="flex items-center gap-1.5 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-md shadow-zinc-950/50 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: '#f59e0b' }}>
                <Plus size={14} /> Etkinlik
              </button>
            )}
            {activePage === 'tasks' && (
              <button onClick={() => openTaskModal()}
                className="flex items-center gap-1.5 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-md shadow-zinc-950/50 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: '#f59e0b' }}>
                <Plus size={14} /> Görev
              </button>
            )}
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {/* ── Today Dashboard ── */}
          {activePage === 'today' && (
            <div className="p-6 h-full overflow-auto space-y-6 max-w-5xl mx-auto">
              {/* Stats Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Bugünün Etkinlikleri', value: events.filter(e => isToday(parseISO(e.start_date))).length, icon: CalendarDays, color: 'text-sky-600' },
                  { label: 'Yapılacak Görevler', value: tasks.filter(t => t.status === 'todo').length, icon: CheckSquare, color: 'text-slate-500' },
                  { label: 'Acil Bekleyen', value: tasks.filter(t => t.priority === 'urgent' && t.status !== 'done').length, icon: AlertCircle, color: 'text-red-500' },
                  { label: 'Tamamlanan', value: tasks.filter(t => t.status === 'done').length, icon: CheckCircle2, color: 'text-emerald-500' },
                ].map((stat, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-200">
                      <stat.icon size={18} className={stat.color} />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                      <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Weather & Motivation Widget */}
              <div className="bg-gradient-to-r from-sky-500 to-indigo-500 rounded-2xl p-5 mb-6 text-white shadow-md flex flex-wrap gap-4 items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold mb-1">Harika bir gün! 🚀</h2>
                  <p className="text-sm text-sky-100">Bugün hedeflerine ulaşmak için mükemmel bir fırsat. Komuta merkezindesin, görevlere başla!</p>
                </div>
                <div className="flex items-center gap-3">
                  <Sun size={36} className="text-amber-300 drop-shadow-sm" />
                  <div className="text-right">
                    <p className="text-2xl font-bold">24°C</p>
                    <p className="text-xs text-sky-100 uppercase font-semibold tracking-wider">Açık / Güneşli</p>
                  </div>
                </div>
              </div>

              {/* Main Split */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">

                {/* Left: Events */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-200/60">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Calendar size={16} className="text-sky-600" /> Ajanda - Bugün
                    </h2>
                    <button onClick={() => openEventModal()} className="text-xs bg-sky-500 hover:bg-sky-600 text-white font-bold px-2.5 py-1.5 rounded-lg transition-colors">YENİ</button>
                  </div>
                  <div className="space-y-3">
                    {events.filter(e => isToday(parseISO(e.start_date))).length === 0 ? (
                      <div className="flex flex-col items-center justify-center text-center py-10 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 mb-3 hover:scale-105 transition-transform cursor-pointer" onClick={() => openEventModal()}>
                          <Calendar size={20} className="text-sky-500" />
                        </div>
                        <p className="text-sm font-bold text-slate-700">Bugün etkinlik yok</p>
                        <p className="text-xs text-slate-500 mt-1 px-4">Gününüz tamamen size ait. Rahatlayın veya yeni bir plan yapın.</p>
                      </div>
                    ) : (
                      events.filter(e => isToday(parseISO(e.start_date))).sort((a, b) => parseISO(a.start_date) - parseISO(b.start_date)).map(event => (
                        <div key={event.id} onClick={() => openEventModal(event)} className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-start gap-3 cursor-pointer hover:border-sky-500/50 transition-colors">
                          <div className="shrink-0 w-1.5 h-10 rounded-full" style={{ backgroundColor: categories.find(c => c.id === event.category_id)?.color || '#f59e0b' }} />
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{event.title}</p>
                            <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                              <span className="flex items-center gap-1"><Clock size={12} /> {format(parseISO(event.start_date), 'HH:mm')}</span>
                              {event.location && <span className="flex items-center gap-1"><MapPin size={12} /> {event.location}</span>}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Right: Urgent & Pending Tasks */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-200/60">
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <AlertCircle size={16} className="text-red-500" /> Dikkat Gerektiren Görevler
                    </h2>
                    <button onClick={() => openTaskModal()} className="text-xs bg-sky-500 hover:bg-sky-600 text-white font-bold px-2.5 py-1.5 rounded-lg transition-colors">EKLE</button>
                  </div>
                  <div className="space-y-2">
                    {tasks.filter(t => t.priority === 'urgent' && t.status !== 'done').length === 0 && tasks.filter(t => t.status !== 'done').length === 0 ? (
                      <div className="flex flex-col items-center justify-center text-center py-10 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 mb-3 hover:scale-105 transition-transform cursor-pointer" onClick={() => openTaskModal()}>
                          <CheckCircle2 size={20} className="text-emerald-500" />
                        </div>
                        <p className="text-sm font-bold text-slate-700">Tüm görevler tamamlandı</p>
                        <p className="text-xs text-slate-500 mt-1 px-4">Harika iş çıkardınız! Bekleyen acil bir görev bulunmuyor.</p>
                      </div>
                    ) : (
                      // Show urgent first, then high, up to 5 tasks
                      tasks.filter(t => t.status !== 'done')
                        .sort((a, b) => {
                          const pMap = { urgent: 4, high: 3, medium: 2, low: 1 }
                          return (pMap[b.priority] || 0) - (pMap[a.priority] || 0)
                        })
                        .slice(0, 5)
                        .map(task => {
                          const priority = PRIORITY_MAP[task.priority]
                          const status = STATUS_MAP[task.status]
                          return (
                            <div key={task.id} className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center gap-3 hover:border-zinc-700 transition-colors">
                              <button onClick={() => handleToggleTask(task)} className={cn('shrink-0', status.color)}>
                                <status.icon size={16} className={task.status === 'in_progress' ? 'animate-spin' : ''} />
                              </button>
                              <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openTaskModal(task)}>
                                <p className="text-sm font-medium text-slate-800 truncate hover:text-sky-600 transition-colors">{task.title}</p>
                              </div>
                              <span className={cn('text-[10px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider shrink-0 cursor-pointer hover:opacity-80 transition-opacity', priority.bg, priority.color)} onClick={() => openTaskModal(task)}>
                                {priority.label}
                              </span>
                            </div>
                          )
                        })
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ── Calendar Page ── */}
          {activePage === 'calendar' && (
            <div className="h-full overflow-y-auto overflow-x-hidden">
              {currentView === 'month' ? (
                <CalendarGrid
                  currentDate={currentDateObj}
                  events={events}
                  categories={categories}
                  onDayClick={handleDayClick}
                  onEventClick={openEventModal}
                />
              ) : (
                <WeekView
                  currentDate={currentDateObj}
                  events={events}
                  categories={categories}
                  onEventClick={openEventModal}
                  onSlotClick={(dt) => { setSelectedDay(dt.toISOString()); openEventModal() }}
                />
              )}
            </div>
          )}

          {/* ── Kanban Board Page ── */}
          {activePage === 'kanban' && (
            <div className="p-6 h-full flex flex-col overflow-hidden">
              <KanbanBoard
                tasks={tasks}
                categories={categories}
                friends={friends}
                onTaskMove={handleTaskStatusUpdate}
                onEdit={(t) => openTaskModal(t)}
                onAddNew={(status) => openTaskModal({ status })}
              />
            </div>
          )}

          {/* ── Friends Page ── */}
          {activePage === 'friends' && (
            <div className="p-6 max-w-2xl mx-auto">
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="px-5 py-4 border-b border-slate-200/60 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-800">Arkadaş Listesi</h3>
                  <span className="text-xs font-semibold text-sky-600 bg-amber-950 px-2 py-0.5 rounded-full">{friends.length} kişi</span>
                </div>
                {friends.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <Users size={32} className="text-slate-300 mb-3" />
                    <p className="text-sm text-slate-500">Henüz arkadaş eklemediniz</p>
                    <p className="text-xs text-slate-500 mt-1">Etkinliklere katılımcı ekleyerek bağlantı kurabilirsiniz</p>
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-800">
                    {friends.map((f, idx) => {
                      const avatarGradients = [
                        '#f59e0b',
                        '#f59e0b',
                        '#f59e0b',
                        '#f59e0b',
                        '#f59e0b',
                      ]
                      return (
                        <div key={f.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0 shadow-sm"
                            style={{ background: avatarGradients[idx % avatarGradients.length] }}>
                            {f.full_name?.[0] || f.username?.[0] || '?'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-800">{f.full_name || f.username}</p>
                            <p className="text-xs text-slate-500">@{f.username}</p>
                          </div>
                          <button onClick={() => { openEventModal() }}
                            className="text-xs text-white font-semibold px-3 py-1.5 rounded-lg transition-all shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98]"
                            style={{ background: '#f59e0b' }}>
                            Davet Et
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Metrics / Archive Page ── */}
          {activePage === 'metrics' && (
            <div className="p-6 h-full overflow-auto space-y-6">
              <h2 className="text-xl font-bold text-slate-900 mb-2">Arşiv & Metrikler</h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-center items-center text-center">
                  <p className="text-sm font-semibold text-slate-500 mb-1">Toplam Görev</p>
                  <p className="text-4xl font-extrabold text-slate-800">{tasks.length}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-center items-center text-center">
                  <p className="text-sm font-semibold text-slate-500 mb-1">Tamamlanan</p>
                  <p className="text-4xl font-extrabold text-emerald-500">{tasks.filter(t => t.status === 'done').length}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-center items-center text-center">
                  <p className="text-sm font-semibold text-slate-500 mb-1">Başarı Oranı</p>
                  <p className="text-4xl font-extrabold text-sky-500">
                    {tasks.length > 0 ? Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100) : 0}%
                  </p>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-base font-bold text-slate-800 mb-4">Kategori Bazlı Dağılım</h3>
                <div className="space-y-4">
                  {categories.map(cat => {
                    const catTasks = tasks.filter(t => t.category_id === cat.id)
                    if (catTasks.length === 0) return null
                    const completed = catTasks.filter(t => t.status === 'done').length
                    const pct = Math.round((completed / catTasks.length) * 100)
                    return (
                      <div key={cat.id}>
                        <div className="flex justify-between text-sm mb-1 font-medium text-slate-600">
                          <span className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                            {cat.name}
                          </span>
                          <span>{completed} / {catTasks.length} ({pct}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div className="h-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: cat.color }} />
                        </div>
                      </div>
                    )
                  })}
                  {tasks.length === 0 && <p className="text-sm text-slate-500 text-center py-4">Kategori verisi yok.</p>}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── Floating Action Button (FAB) ── */}
      <div className="fixed bottom-8 right-8 z-40 group flex flex-col-reverse items-end gap-3">
        {/* Main FAB */}
        <button
          onClick={() => setFabOpen(!fabOpen)}
          className="w-14 h-14 bg-sky-500 hover:bg-sky-600 rounded-full flex justify-center items-center shadow-lg shadow-sky-500/30 text-white transition-transform duration-300 hover:scale-110 active:scale-95">
          <Plus size={28} className={cn("transition-transform duration-300", (fabOpen) ? "rotate-45" : "group-hover:rotate-45")} />
        </button>
        {/* Hidden menu items */}
        <div className={cn(
          "flex-col items-end gap-3 animate-in zoom-in-95 slide-in-from-bottom-5 duration-200 mb-2",
          fabOpen ? "flex" : "hidden group-hover:flex"
        )}>
          <button onClick={() => { openEventModal(); setFabOpen(false); }} className="flex items-center gap-2.5 px-4 py-2.5 bg-white text-slate-700 font-semibold text-sm rounded-full shadow-lg border border-slate-100 hover:bg-slate-50 hover:text-sky-600 transition-colors">
            <Calendar size={18} className="text-sky-500" /> Etkinlik
          </button>
          <button onClick={() => { openTaskModal(); setFabOpen(false); }} className="flex items-center gap-2.5 px-4 py-2.5 bg-white text-slate-700 font-semibold text-sm rounded-full shadow-lg border border-slate-100 hover:bg-slate-50 hover:text-emerald-600 transition-colors">
            <CheckSquare size={18} className="text-emerald-500" /> Görev
          </button>
        </div>
      </div>

      {/* ── Modals ── */}
      <EventModal
        open={eventModalOpen}
        onClose={handleEventModalClose}
        initialDate={selectedDay ? parseISO(selectedDay) : new Date()}
        editEvent={editingEvent}
        categories={categories}
        friends={friendsForSelect}
        userId={user.id}
      />

      <TaskModal
        open={taskModalOpen}
        onClose={handleTaskModalClose}
        editTask={editingTask}
        categories={categories}
        friends={friendsForSelect}
        userId={user.id}
      />

      {detailEvent && (
        <EventDetailPanel
          event={detailEvent}
          categories={categories}
          onClose={() => setDetailEvent(null)}
          onEdit={(e) => { setDetailEvent(null); openEventModal(e) }}
          onDelete={handleDeleteEvent}
          currentUserId={user.id}
          onRSVP={handleRSVP}
        />
      )}

      {/* ── Quick Add Modal ── */}
      {quickAddOpen && (
        <div className="fixed inset-0 z-[9999] flex items-start justify-center pt-[20vh]" onClick={() => setQuickAddOpen(false)}>
          <div className="absolute inset-0 bg-slate-50/60 backdrop-blur-sm" />
          <div className="relative w-full max-w-xl bg-white border border-zinc-700/50 shadow-2xl rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleQuickAddSubmit} className="flex items-center gap-3 px-4 py-3">
              <Zap size={20} className="text-sky-600 shrink-0" />
              <input
                autoFocus
                value={quickAddText}
                onChange={(e) => setQuickAddText(e.target.value)}
                placeholder="Hızlı görev ekle... (Örn: İHA raporunu hazırla)"
                className="flex-1 bg-transparent border-none text-slate-900 placeholder:text-slate-400 text-lg focus:outline-none focus:ring-0"
              />
              <span className="text-[10px] font-bold tracking-widest text-slate-400 bg-slate-100 px-2 py-1 rounded">ENTER</span>
            </form>
          </div>
        </div>
      )}

      <ToastContainer />
      <OfflineBanner />
    </div>
  )
}
