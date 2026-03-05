import { useState } from 'react'
import { CheckCircle2, Circle, Loader2, Zap, Calendar, MessageSquare, AlertCircle, Plus } from 'lucide-react'

// Utilities
const cn = (...classes) => classes.filter(Boolean).join(' ')
const STATUS_MAP = {
    todo: { label: 'Yapılacaklar', icon: Circle, color: 'text-slate-500', bar: 'bg-slate-300' },
    in_progress: { label: 'Devam Edenler', icon: Loader2, color: 'text-sky-500', bar: 'bg-sky-400' },
    done: { label: 'Tamamlananlar', icon: CheckCircle2, color: 'text-emerald-500', bar: 'bg-emerald-400' }
}

const PRIORITY_MAP = {
    low: { label: 'Düşük', color: 'text-slate-500', bg: 'bg-slate-100' },
    medium: { label: 'Orta', color: 'text-sky-600', bg: 'bg-sky-100' },
    high: { label: 'Yüksek', color: 'text-orange-600', bg: 'bg-orange-100' },
    urgent: { label: 'Acil', color: 'text-rose-600', bg: 'bg-rose-100' },
}

export default function KanbanBoard({ tasks, categories, friends, onTaskMove, onEdit, onAddNew }) {
    const [draggedTaskId, setDraggedTaskId] = useState(null)

    const handleDragStart = (e, taskId) => {
        setDraggedTaskId(taskId)
        e.dataTransfer.effectAllowed = 'move'
        // For Firefox compatibility
        e.dataTransfer.setData('text/plain', taskId)
    }

    const handleDragOver = (e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
    }

    const handleDrop = (e, status) => {
        e.preventDefault()
        if (!draggedTaskId) return

        const task = tasks.find(t => t.id === draggedTaskId)
        if (task && task.status !== status) {
            onTaskMove(task, status)
        }
        setDraggedTaskId(null)
    }

    const columns = ['todo', 'in_progress', 'done']

    return (
        <div className="flex-1 flex gap-4 overflow-x-auto pb-4 pt-2">
            {columns.map(statusId => {
                const columnTasks = tasks.filter(t => t.status === statusId)
                const config = STATUS_MAP[statusId]
                const Icon = config.icon

                return (
                    <div
                        key={statusId}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, statusId)}
                        className="flex-1 min-w-[300px] flex flex-col bg-slate-100/50 rounded-2xl border border-slate-200 overflow-hidden"
                    >
                        {/* Column Header */}
                        <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between sticky top-0 z-10">
                            <div className="flex items-center gap-2">
                                <Icon size={16} className={config.color} />
                                <h3 className="text-sm font-bold text-slate-800">{config.label}</h3>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                                    {columnTasks.length}
                                </span>
                                <button
                                    onClick={() => onAddNew(statusId)}
                                    className="p-1 rounded-md hover:bg-slate-100 text-slate-400 hover:text-sky-600 transition-colors"
                                    title="Yeni Görev Ekle"
                                >
                                    <Plus size={16} />
                                </button>
                            </div>
                        </div>

                        {/* Column Body */}
                        <div className="flex-1 p-3 overflow-y-auto space-y-3">
                            {columnTasks.map(task => {
                                const priority = PRIORITY_MAP[task.priority] || PRIORITY_MAP.medium
                                const category = categories.find(c => c.id === task.category_id)
                                const assignee = friends.find(f => f.friend_id === task.assigned_to)?.friend_users

                                // Progress calculations for subtasks
                                let progress = 0
                                if (task.subtasks && task.subtasks.length > 0) {
                                    progress = Math.round((task.subtasks.filter(s => s.completed).length / task.subtasks.length) * 100)
                                }

                                return (
                                    <div
                                        key={task.id}
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, task.id)}
                                        onClick={() => onEdit(task)}
                                        className={cn(
                                            "bg-white p-3 rounded-xl border border-slate-200 shadow-sm cursor-grab active:cursor-grabbing hover:border-slate-300 transition-all",
                                            draggedTaskId === task.id ? 'opacity-50' : 'opacity-100'
                                        )}
                                    >
                                        <div className="flex items-start justify-between mb-2">
                                            <div className="flex gap-1">
                                                {category && (
                                                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100" style={{ color: category.color }}>
                                                        {category.name}
                                                    </span>
                                                )}
                                                <span className={cn('text-[10px] uppercase font-bold px-1.5 py-0.5 rounded', priority.bg, priority.color)}>
                                                    {priority.label}
                                                </span>
                                            </div>
                                            {task.priority === 'urgent' && <AlertCircle size={14} className="text-rose-500 shrink-0" />}
                                        </div>

                                        <p className="text-sm text-slate-900 font-semibold mb-3 leading-snug">{task.title}</p>

                                        {/* Progress Bar if Subtasks exist */}
                                        {task.subtasks && task.subtasks.length > 0 && (
                                            <div className="mb-3">
                                                <div className="flex items-center justify-between text-[10px] font-medium text-slate-500 mb-1">
                                                    <span>{task.subtasks.filter(s => s.completed).length}/{task.subtasks.length}</span>
                                                    <span>{progress}%</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                                    <div className={cn("h-full transition-all duration-300", config.bar)} style={{ width: `${progress}%` }} />
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between mt-auto">
                                            <div className="flex items-center gap-2">
                                                {task.due_date && (
                                                    <div className="flex items-center gap-1 text-[10px] text-slate-500 bg-slate-50 px-1.5 py-0.5 rounded">
                                                        <Calendar size={10} />
                                                        <span>{new Date(task.due_date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</span>
                                                    </div>
                                                )}
                                            </div>

                                            {assignee && (
                                                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-[10px] font-bold text-white shadow-sm ring-2 ring-white" title={assignee.full_name}>
                                                    {assignee.full_name?.charAt(0)}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}

                            {columnTasks.length === 0 && (
                                <div className="h-20 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center text-xs font-semibold text-slate-400">
                                    Görev Yok
                                </div>
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
