// src/store/useAppStore.js
import { create } from 'zustand'
import { persist, devtools } from 'zustand/middleware'

const useAppStore = create(
  devtools(
    persist(
      (set, get) => ({
        // ── Auth State ──────────────────────────────────
        user: null,
        profile: null,
        session: null,
        setUser: (user) => set({ user }),
        setProfile: (profile) => set({ profile }),
        setSession: (session) => set({ session }),
        clearAuth: () => set({ user: null, profile: null, session: null }),

        // ── Calendar State ──────────────────────────────
        currentView: 'month',   // 'month' | 'week'
        currentDate: new Date().toISOString(),
        events: [],
        setCurrentView: (view) => set({ currentView: view }),
        setCurrentDate: (date) => set({ currentDate: date }),
        setEvents: (events) => set({ events }),
        addEvent: (event) => set((state) => ({ events: [...state.events, event] })),
        updateEvent: (id, updated) =>
          set((state) => ({
            events: state.events.map((e) => (e.id === id ? { ...e, ...updated } : e)),
          })),
        removeEvent: (id) =>
          set((state) => ({ events: state.events.filter((e) => e.id !== id) })),

        // ── Tasks State ─────────────────────────────────
        tasks: [],
        taskFilter: 'all',     // 'all' | 'todo' | 'in_progress' | 'done'
        setTasks: (tasks) => set({ tasks }),
        setTaskFilter: (filter) => set({ taskFilter: filter }),
        addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),
        updateTask: (id, updated) =>
          set((state) => ({
            tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...updated } : t)),
          })),
        removeTask: (id) =>
          set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),

        // ── Categories State ────────────────────────────
        categories: [],
        setCategories: (categories) => set({ categories }),

        // ── Notifications State ─────────────────────────
        notifications: [],
        unreadCount: 0,
        setNotifications: (notifications) =>
          set({
            notifications,
            unreadCount: notifications.filter((n) => !n.is_read).length,
          }),
        addNotification: (notification) =>
          set((state) => ({
            notifications: [notification, ...state.notifications],
            unreadCount: state.unreadCount + 1,
          })),
        markNotificationRead: (id) =>
          set((state) => ({
            notifications: state.notifications.map((n) =>
              n.id === id ? { ...n, is_read: true } : n
            ),
            unreadCount: Math.max(0, state.unreadCount - 1),
          })),
        clearAllNotifications: () =>
          set((state) => ({
            notifications: state.notifications.map((n) => ({ ...n, is_read: true })),
            unreadCount: 0,
          })),

        // ── Friends State ───────────────────────────────
        friends: [],
        setFriends: (friends) => set({ friends }),

        // ── UI State ────────────────────────────────────
        sidebarOpen: true,
        selectedDay: null,
        eventModalOpen: false,
        taskModalOpen: false,
        editingEvent: null,
        editingTask: null,
        focusTask: null,
        setSidebarOpen: (open) => set({ sidebarOpen: open }),
        setSelectedDay: (day) => set({ selectedDay: day }),
        openEventModal: (event = null) => set({ eventModalOpen: true, editingEvent: event }),
        closeEventModal: () => set({ eventModalOpen: false, editingEvent: null }),
        openTaskModal: (task = null) => set({ taskModalOpen: true, editingTask: task }),
        closeTaskModal: () => set({ taskModalOpen: false, editingTask: null }),
        setFocusTask: (task) => set({ focusTask: task }),
      }),
      {
        name: 'senkron-storage',
        partialize: (state) => ({
          currentView: state.currentView,
          sidebarOpen: state.sidebarOpen,
          taskFilter: state.taskFilter,
        }),
      }
    )
  )
)

export default useAppStore
