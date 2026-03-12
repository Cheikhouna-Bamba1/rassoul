import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import api from '../api/axios'
import { toast } from 'react-toastify'

const QUARTERS = ['T1', 'T2', 'T3', 'T4']
const QUARTER_LABELS = { T1: 'Jan–Mar', T2: 'Avr–Jun', T3: 'Jul–Sep', T4: 'Oct–Déc' }

function StatCard({ label, value, sub, color = 'text-gray-900', bg = 'bg-white' }) {
    return (
        <div className={`card overflow-hidden relative group border-none shadow-sm ${bg}`}>
            <div className="relative z-10">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-2">{label}</p>
                <p className={`text-4xl font-black ${color}`}>{value}</p>
                {sub && <p className="text-[10px] font-bold text-gray-400 mt-2 uppercase tracking-wider">{sub}</p>}
            </div>
            <div className="absolute inset-0 bg-white/40 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
        </div>
    )
}

function ProgressRing({ rate }) {
    const color = rate === 100 ? '#16a34a' : rate >= 90 ? '#2563eb' : rate >= 60 ? '#d97706' : '#dc2626'
    return (
        <div className="relative w-32 h-32 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90">
                <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-gray-100" />
                <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" 
                    strokeDasharray={364.4}
                    strokeDashoffset={364.4 - (364.4 * rate) / 100}
                    strokeLinecap={rate > 0 ? "round" : "butt"}
                    className="transition-all duration-1000 ease-out"
                    style={{ color }}
                />
            </svg>
            <div className="absolute text-center">
                <span className="text-3xl font-black block leading-none">{rate}%</span>
                <span className="text-[8px] font-black uppercase tracking-widest text-gray-400">Taux</span>
            </div>
        </div>
    )
}

export default function StatisticsPage() {
    const { user } = useSelector(s => s.auth)
    const [period, setPeriod] = useState('quarterly')
    const [year, setYear] = useState(new Date().getFullYear())
    const [quarter, setQuarter] = useState('T1')
    const [stats, setStats] = useState(null)
    const [bonuses, setBonuses] = useState([])
    const [loading, setLoading] = useState(false)
    const [bonusLoading, setBonusLoading] = useState(false)

    const fetchStats = async () => {
        setLoading(true)
        try {
            const params = { period, year }
            if (period === 'quarterly') params.quarter = quarter
            const res = await api.get('/stats/', { params })
            setStats(res.data)
        } catch {
            toast.error('Erreur lors du chargement des statistiques.')
        } finally {
            setLoading(false)
        }
    }

    const fetchBonuses = async () => {
        setBonusLoading(true)
        try {
            const res = await api.get('/stats/bonuses/', { params: { year } })
            setBonuses(res.data.bonuses || [])
        } catch {
            toast.error('Erreur lors du chargement des primes.')
        } finally {
            setBonusLoading(false)
        }
    }

    useEffect(() => { fetchStats() }, [period, year, quarter])
    useEffect(() => { fetchBonuses() }, [year])

    const rateColor = (rate) =>
        rate === 100 ? 'text-green-600' : rate >= 90 ? 'text-primary-600' : rate >= 60 ? 'text-amber-600' : 'text-red-600'

    const bonusColor = (bonus) =>
        bonus === 100000 ? 'bg-yellow-50/50 border-yellow-200'
            : bonus === 30000 ? 'bg-primary-50/50 border-primary-100'
                : 'bg-gray-50/50 border-gray-100'

    const YEARS = [new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2]

    return (
        <div className="animate-fade-in">
            <div className="page-header relative">
                <h1 className="text-4xl font-black text-gray-900 tracking-tighter leading-none mb-2">Performances Académiques</h1>
                <p className="text-gray-500 font-medium text-lg">Tableau bord des primes et des objectifs ESMT.</p>
            </div>

            {/* Controls with Glass Effect */}
            <div className="glass-panel rounded-3xl p-6 mb-8 border-none relative overflow-hidden">
                <div className="relative z-10 flex flex-wrap items-center gap-8">
                    <div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Période d'évaluation</p>
                        <div className="flex bg-gray-100/50 p-1 rounded-xl">
                            {['quarterly', 'annual'].map(p => (
                                <button key={p} onClick={() => setPeriod(p)}
                                    className={`px-6 py-2 text-xs rounded-lg font-black transition-all uppercase tracking-wider ${period === p ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                                        }`}>
                                    {p === 'quarterly' ? 'Trimestriel' : 'Annuel'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="h-12 w-px bg-gray-200 hidden md:block" />

                    <div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Année académique</p>
                        <select value={year} onChange={e => setYear(parseInt(e.target.value))}
                            className="bg-primary-50 border border-primary-100 rounded-xl px-4 py-2 text-xs font-black text-primary-700 focus:ring-4 focus:ring-primary-100 cursor-pointer outline-none hover:bg-primary-100 transition-all uppercase tracking-wider">
                            {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </div>

                    {period === 'quarterly' && (
                        <>
                            <div className="h-12 w-px bg-gray-200 hidden md:block" />
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Trimestre</p>
                                <div className="flex gap-2">
                                    {QUARTERS.map(q => (
                                        <button key={q} onClick={() => setQuarter(q)}
                                            className={`px-4 py-2 text-xs rounded-xl font-black transition-all uppercase tracking-widest ${quarter === q ? 'bg-primary-600 text-white shadow-lg shadow-primary-200' : 'bg-white text-gray-400 border border-gray-100 hover:bg-gray-50'
                                                }`}>
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary-100/50 rounded-full -mr-16 -mt-16 blur-3xl opacity-50" />
            </div>

            {/* Stats grid */}
            {loading ? (
                <div className="flex justify-center py-20">
                    <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
                </div>
            ) : stats ? (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        <StatCard label="Tâches Assignées" value={stats.total} sub="Charge de travail" />
                        <StatCard label="Complétées" value={stats.completed} sub="Toutes périodes" color="text-green-600" />
                        <StatCard label="Dans les Délais" value={stats.on_time} sub="Objectif ESMT" color="text-primary-600" />
                        <StatCard label="En Retard" value={stats.overdue} sub="Alerte gestion" color="text-red-500" />
                    </div>

                    {/* Premium Progress Section */}
                    <div className="card mb-10 overflow-hidden relative border-none shadow-2xl bg-[#1a3a6e] text-white p-10">
                        <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
                            <ProgressRing rate={stats.on_time_rate} />
                            <div className="flex-1 text-center md:text-left">
                                <div className="inline-flex items-center gap-2 bg-esmt-gold/20 text-esmt-gold px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-4">
                                    Analyse de Performance
                                </div>
                                <h3 className="text-3xl font-black mb-3">Taux de Maîtrise Temporelle</h3>
                                <p className="text-white/70 font-medium max-w-xl leading-relaxed">
                                    Votre taux actuel est de {stats.on_time_rate}%. ESMT encourage ses membres à maintenir un taux supérieur à 90% pour garantir l'excellence opérationnelle et académique.
                                </p>
                            </div>
                        </div>
                        <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />
                    </div>

                    {/* Prime indicator */}
                    {stats.on_time_rate >= 90 && (
                        <div className={`mt-8 rounded-3xl px-8 py-6 border-none shadow-xl ${stats.on_time_rate === 100
                            ? 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-white'
                            : 'bg-gradient-to-r from-primary-600 to-primary-800 text-white'
                            }`}>
                            <div className="flex items-center gap-6">
                                <div className="p-4 bg-white/20 rounded-2xl backdrop-blur-md">
                                    <span className="text-3xl font-black">
                                        {(stats.on_time_rate === 100 ? 100000 : 30000).toLocaleString()} <small className="text-sm font-bold opacity-80">F</small>
                                    </span>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest opacity-80 mb-1">
                                        Félicitations - Prime {stats.on_time_rate === 100 ? 'Complète' : 'Partielle'} générée
                                    </p>
                                    <p className="text-lg font-bold leading-tight">
                                        {stats.on_time_rate === 100
                                            ? 'Performance exceptionnelle : 100% de respect des délais.'
                                            : 'Excellente gestion : Objectif de 90% atteint.'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            ) : null}

            {/* Bonuses table */}
            <div className="card mt-12 border-none shadow-sm bg-gray-50/30">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h3 className="font-black text-gray-900 text-2xl tracking-tighter uppercase">Tableau d'Excellence {year}</h3>
                        <p className="text-xs font-medium text-gray-400">Classement des primes basées sur la rigueur temporelle.</p>
                    </div>
                    <button onClick={fetchBonuses} className="btn-secondary text-[10px] font-black uppercase tracking-widest px-6 py-2 rounded-full border-none shadow-sm bg-white hover:bg-gray-50 transition-all">
                        Actualiser
                    </button>
                </div>

                {bonusLoading ? (
                    <div className="flex justify-center py-12">
                        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
                    </div>
                ) : bonuses.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl border border-gray-100 italic text-gray-400 text-sm">
                        Aucune donnée disponible pour l'année académique {year}.
                    </div>
                ) : (
                    <div className="grid gap-4">
                        {bonuses.map((b, i) => (
                            <div key={b.user_id}
                                className={`flex items-center gap-6 p-5 rounded-2xl border-none shadow-sm transition-all hover:shadow-md ${bonusColor(b.bonus)}`}>
                                {/* Rank */}
                                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-white/50 text-xs font-black text-gray-400">
                                    {i + 1}
                                </div>

                                {/* User info */}
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="font-black text-gray-900 tracking-tight">{b.user_name}</span>
                                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest bg-white/50 px-2 py-0.5 rounded-md">
                                            {b.role}
                                        </span>
                                        {b.user_id === user?.id && (
                                            <span className="text-[9px] bg-primary-600 text-white px-2 py-0.5 rounded-md font-black uppercase tracking-widest shadow-sm">
                                                VOUS
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-wider text-gray-400">
                                        <span>{b.total_tasks} tâches</span>
                                        <span className="w-1 h-1 bg-gray-300 rounded-full" />
                                        <span className="text-primary-600">{b.on_time_tasks} Respect des délais</span>
                                    </div>
                                </div>

                                {/* Completion rate */}
                                <div className="text-center px-4 border-x border-gray-100/50">
                                    <div className={`text-2xl font-black leading-none ${rateColor(b.completion_rate)}`}>
                                        {b.completion_rate}%
                                    </div>
                                    <div className="text-[8px] font-black uppercase tracking-widest text-gray-400 mt-1 tracking-tighter">Maîtrise</div>
                                </div>

                                {/* Bonus */}
                                <div className="text-right min-w-[140px]">
                                    {b.bonus > 0 ? (
                                        <div>
                                            <p className="font-black text-esmt-gold text-xl leading-none">
                                                {b.bonus.toLocaleString()} <small className="text-[10px] opacity-70">F</small>
                                            </p>
                                            <p className="text-[8px] font-black uppercase tracking-widest text-gray-400 mt-1 tracking-widest">Prime Accordée</p>
                                        </div>
                                    ) : (
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-300">Aucune prime</p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
