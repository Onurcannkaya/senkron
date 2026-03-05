import { useState, useEffect, useRef } from 'react'
import { Play, Pause, X, Music2, VolumeX, CheckSquare, Square } from 'lucide-react'

// Using a reliable public domain nature sound
const AMBIENT_SOUND_URL = 'https://assets.mixkit.co/active_storage/sfx/2591/2591-preview.mp3'

export default function FocusMode({ task, onFinish, onToggleSubtask }) {
    const [timeLeft, setTimeLeft] = useState(25 * 60) // 25 min pomodoro
    const [isRunning, setIsRunning] = useState(false)
    const [ambientOn, setAmbientOn] = useState(false)
    const audioRef = useRef(null)

    // Setup audio on mount
    useEffect(() => {
        audioRef.current = new Audio(AMBIENT_SOUND_URL)
        audioRef.current.loop = true
        return () => {
            if (audioRef.current) {
                audioRef.current.pause()
                audioRef.current = null
            }
        }
    }, [])

    // Handle ambient toggle
    useEffect(() => {
        if (audioRef.current) {
            if (ambientOn) audioRef.current.play().catch(e => console.log('Audio error:', e))
            else audioRef.current.pause()
        }
    }, [ambientOn])

    // Timer logic
    useEffect(() => {
        let interval;
        if (isRunning && timeLeft > 0) {
            interval = setInterval(() => {
                setTimeLeft(prev => prev - 1)
            }, 1000)
        } else if (timeLeft === 0) {
            setIsRunning(false)
        }
        return () => clearInterval(interval)
    }, [isRunning, timeLeft])

    const formatTime = (secs) => {
        const m = Math.floor(secs / 60).toString().padStart(2, '0')
        const s = (secs % 60).toString().padStart(2, '0')
        return `${m}:${s}`
    }

    const handleFinish = () => {
        const timeSpentSeconds = (25 * 60) - timeLeft
        onFinish(task, timeSpentSeconds)
    }

    return (
        <div className="fixed inset-0 z-[9999] bg-slate-900 flex flex-col pt-12 items-center text-slate-100 font-sans">
            <div className="w-full max-w-2xl px-6 flex flex-col items-center">

                {/* Header Action */}
                <div className="w-full flex justify-between items-center mb-16">
                    <button onClick={() => setAmbientOn(!ambientOn)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-full font-semibold transition-all ${ambientOn ? 'bg-sky-500/20 text-sky-400' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}>
                        {ambientOn ? <Music2 size={18} /> : <VolumeX size={18} />}
                        {ambientOn ? 'Doğa Sesi Açık' : 'Doğa Sesi Kapalı'}
                    </button>
                    <button onClick={handleFinish} className="flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-white transition-colors">
                        <X size={20} /> Çıkış Yap
                    </button>
                </div>

                {/* Task Title */}
                <h1 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-emerald-400 mb-2text-center leading-tight mb-8">
                    {task.title}
                </h1>

                {/* Timer */}
                <div className="relative mb-16">
                    <div className="text-[9rem] font-black tracking-tighter leading-none" style={{ textShadow: '0 10px 40px rgba(0,0,0,0.5)' }}>
                        {formatTime(timeLeft)}
                    </div>
                    <button
                        onClick={() => setIsRunning(!isRunning)}
                        className="absolute left-1/2 -bottom-10 -translate-x-1/2 w-20 h-20 bg-sky-500 hover:bg-sky-400 rounded-full flex items-center justify-center text-white shadow-xl shadow-sky-500/20 transition-all hover:scale-105 active:scale-95"
                    >
                        {isRunning ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-2" />}
                    </button>
                </div>

                {/* Subtasks (if any) */}
                {task.subtasks && task.subtasks.length > 0 && (
                    <div className="w-full max-w-md bg-slate-800/50 backdrop-blur-md rounded-3xl p-6 border border-slate-700/50">
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Alt Görevler</h3>
                        <div className="space-y-3">
                            {task.subtasks.map(st => (
                                <div key={st.id} className="flex items-center gap-3">
                                    <button onClick={() => onToggleSubtask(task.id, st.id)} className={`shrink-0 transition-colors ${st.done ? 'text-emerald-400' : 'text-slate-500 hover:text-sky-400'}`}>
                                        {st.done ? <CheckSquare size={22} /> : <Square size={22} />}
                                    </button>
                                    <span className={`text-base font-medium ${st.done ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                                        {st.title}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

            </div>
        </div>
    )
}
