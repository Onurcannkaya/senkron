# SENKRON — Kurulum Rehberi

## 1. Proje Oluşturma

```bash
# Vite + React projesi oluştur
npm create vite@latest senkron -- --template react
cd senkron

# Temel bağımlılıkları yükle
npm install

# Supabase client
npm install @supabase/supabase-js

# Tailwind CSS v4
npm install tailwindcss @tailwindcss/vite

# Shadcn UI için Radix primitives + class-variance-authority + clsx + tailwind-merge
npm install @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-popover
npm install @radix-ui/react-select @radix-ui/react-toast @radix-ui/react-avatar
npm install @radix-ui/react-checkbox @radix-ui/react-separator @radix-ui/react-tabs
npm install @radix-ui/react-tooltip @radix-ui/react-badge
npm install class-variance-authority clsx tailwind-merge

# Lucide Icons
npm install lucide-react

# PWA Plugin
npm install -D vite-plugin-pwa workbox-window

# Date utilities
npm install date-fns

# React Router
npm install react-router-dom

# Zustand (state management)
npm install zustand

# React Hot Toast (backup for Shadcn toasts)
npm install react-hot-toast
```

## 2. Dosya Yapısı

```
senkron/
├── public/
│   ├── icons/
│   │   ├── icon-192x192.png
│   │   └── icon-512x512.png
│   └── manifest.webmanifest (vite-plugin-pwa otomatik üretir)
├── src/
│   ├── components/
│   │   ├── ui/              ← Shadcn bileşenleri
│   │   ├── calendar/
│   │   │   ├── CalendarGrid.jsx
│   │   │   ├── WeekView.jsx
│   │   │   ├── EventCard.jsx
│   │   │   └── EventModal.jsx
│   │   ├── tasks/
│   │   │   ├── TaskList.jsx
│   │   │   ├── TaskCard.jsx
│   │   │   └── TaskModal.jsx
│   │   ├── layout/
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Header.jsx
│   │   │   └── NotificationPanel.jsx
│   │   └── auth/
│   │       ├── LoginForm.jsx
│   │       └── RegisterForm.jsx
│   ├── hooks/
│   │   ├── useEvents.js
│   │   ├── useTasks.js
│   │   ├── useNotifications.js
│   │   └── useFriends.js
│   ├── lib/
│   │   ├── supabase.js
│   │   └── utils.js
│   ├── store/
│   │   └── useAppStore.js
│   ├── pages/
│   │   ├── CalendarPage.jsx
│   │   ├── TasksPage.jsx
│   │   ├── FriendsPage.jsx
│   │   └── AuthPage.jsx
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── vite.config.js
├── tailwind.config.js
└── .env.local
```

## 3. Environment Variables (.env.local)

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

## 4. Vercel Deployment

```bash
# Vercel CLI yükle
npm install -g vercel

# Build
npm run build

# Deploy
vercel --prod
```

### vercel.json
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }],
  "headers": [
    {
      "source": "/sw.js",
      "headers": [
        { "key": "Cache-Control", "value": "no-cache" },
        { "key": "Service-Worker-Allowed", "value": "/" }
      ]
    }
  ]
}
```

## 5. Supabase Realtime Aktivasyonu

Supabase Dashboard → Database → Replication bölümünden:
- `notifications` tablosunu etkinleştir
- `event_attendees` tablosunu etkinleştir
- `events` tablosunu etkinleştir
- `tasks` tablosunu etkinleştir
