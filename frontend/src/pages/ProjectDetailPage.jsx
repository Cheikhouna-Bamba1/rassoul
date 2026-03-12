import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchProjectDetail, addMember, updateProject } from '../store/projectsSlice'
import { fetchTasks, createTask, updateTask, deleteTask } from '../store/tasksSlice'
import { toast } from 'react-toastify'
import api from '../api/axios'
import { format, isPast } from 'date-fns'
import { fr } from 'date-fns/locale'

const STATUS_CONFIG = {
    a_faire: { label: 'À faire', cls: 'badge-amber', icon: '' },
    en_cours: { label: 'En cours', cls: 'badge-blue', icon: '' },
    termine: { label: 'Terminé', cls: 'badge-green', icon: '' },
}

function TaskCard({ task, currentUser, project, onUpdate, onDelete }) {
    const [status, setStatus] = useState(task.status)
    const isAssignee = task.assigned_to === currentUser?.id
    const isCreator = project?.creator === currentUser?.id
    const canEdit = isAssignee || isCreator
    const overdue = task.is_overdue

    const handleStatusChange = async newStatus => {
        setStatus(newStatus)
        await onUpdate(task.id, { status: newStatus })
    }

    const statusMap = {
        'a_faire': 'badge-amber',
        'en_cours': 'badge-blue',
        'termine': 'badge-green'
    }

    return (
        <div className={`card overflow-hidden group transition-all hover:scale-[1.01] border-l-4 ${status === 'termine' ? 'border-l-green-500' : overdue ? 'border-l-red-500 animate-pulse-slow' : 'border-l-primary-500'}`}>
            <div className="flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <h4 className={`font-bold tracking-tight text-sm uppercase ${status === 'termine' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                            {task.title}
                        </h4>
                        <span className={`badge ${statusMap[status]}`}>
                            {status.replace('_', ' ')}
                        </span>
                        {overdue && status !== 'termine' && (
                            <span className="badge badge-red animate-bounce">RETARD</span>
                        )}
                    </div>
                    {task.description && (
                        <p className="text-gray-500 text-xs mb-2 line-clamp-1 italic">{task.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-[10px] font-bold text-gray-400">
                        <span className="flex items-center gap-1">{format(new Date(task.deadline), 'dd/MM/yyyy HH:mm', { locale: fr })}</span>
                        {task.assigned_to_detail && (
                            <span className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded text-gray-600">{task.assigned_to_detail.full_name}</span>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {canEdit && (
                        <select 
                            value={status} 
                            onChange={e => handleStatusChange(e.target.value)}
                            className="text-[10px] font-bold border-gray-200 rounded-full px-3 py-1 bg-white hover:border-primary-400 outline-none cursor-pointer transition-colors shadow-sm"
                        >
                            <option value="a_faire">À faire</option>
                            <option value="en_cours">En cours</option>
                            <option value="termine">Terminé</option>
                        </select>
                    )}
                    {isCreator && (
                        <button 
                            onClick={() => onDelete(task.id)}
                            className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-all"
                            title="Supprimer la tâche"
                        >
                            Supprimer
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default function ProjectDetailPage() {
    const { id } = useParams()
    const dispatch = useDispatch()
    const { current: project, loading } = useSelector(s => s.projects)
    const { user } = useSelector(s => s.auth)
    const [tasks, setTasks] = useState([])
    const [members, setMembers] = useState([])
    const [allUsers, setAllUsers] = useState([])
    const [statusFilter, setStatusFilter] = useState('all')
    const [userFilter, setUserFilter] = useState('all')
    const [searchQuery, setSearchQuery] = useState('')
    const [showForm, setShowForm] = useState(false)
    const [showMemberForm, setShowMemberForm] = useState(false)
    const [saving, setSaving] = useState(false)
    const [form, setForm] = useState({ title: '', description: '', deadline: '', status: 'a_faire', assigned_to: '' })
    const [memberUserId, setMemberUserId] = useState('')

    useEffect(() => {
        dispatch(fetchProjectDetail(id)).then(action => {
            if (action.payload) {
                setTasks(action.payload.tasks || [])
                setMembers(action.payload.members_detail || [])
            }
        })
        // Load users for assignment dropdown
        api.get('/users/').then(res => setAllUsers(res.data.results || res.data)).catch(() => { })
    }, [id, dispatch])

    const isCreator = project?.creator === user?.id || project?.creator_detail?.id === user?.id

    const filteredTasks = tasks.filter(t => {
        const matchesStatus = statusFilter === 'all' || t.status === statusFilter
        const matchesUser = userFilter === 'all' || t.assigned_to === parseInt(userFilter)
        const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             (t.description || '').toLowerCase().includes(searchQuery.toLowerCase())
        return matchesStatus && matchesUser && matchesSearch
    })

    const handleCreateTask = async e => {
        e.preventDefault()
        setSaving(true)
        const payload = { ...form, project: parseInt(id) }
        if (!payload.assigned_to) delete payload.assigned_to
        const result = await dispatch(createTask(payload))
        setSaving(false)
        if (createTask.fulfilled.match(result)) {
            setTasks(prev => [...prev, result.payload])
            toast.success('Tâche créée !')
            setShowForm(false)
            setForm({ title: '', description: '', deadline: '', status: 'a_faire', assigned_to: '' })
        } else {
            const err = result.payload
            toast.error(err?.assigned_to || err?.project || 'Erreur lors de la création.')
        }
    }

    const handleUpdateTask = async (taskId, data) => {
        const result = await dispatch(updateTask({ id: taskId, data }))
        if (updateTask.fulfilled.match(result)) {
            setTasks(prev => prev.map(t => t.id === taskId ? result.payload : t))
            toast.success('Tâche mise à jour.')
        }
    }

    const handleAddMember = async (e) => {
        e.preventDefault()
        if (!memberUserId) return
        setSaving(true)
        const result = await dispatch(addMember({ projectId: id, userId: memberUserId }))
        setSaving(false)
        if (addMember.fulfilled.match(result)) {
            toast.success('Membre ajouté !')
            setShowMemberForm(false)
            setMemberUserId('')
            dispatch(fetchProjectDetail(id)) // Refresh to get updated member list
        } else {
            toast.error(result.payload?.detail || 'Erreur lors du ajout.')
        }
    }

    const handleDeleteTask = async taskId => {
        if (!window.confirm('Supprimer cette tâche ?')) return
        await dispatch(deleteTask(taskId))
        setTasks(prev => prev.filter(t => t.id !== taskId))
        toast.success('Tâche supprimée.')
    }

    const handleProjectStatusChange = async newStatus => {
        await dispatch(updateProject({ id, data: { status: newStatus } }))
        toast.success('Statut du projet mis à jour.')
    }

    const exportToCal = () => {
        let ics = "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//ESMT//Collaborative Task Manager//FR\n";
        tasks.forEach(t => {
            const dt = new Date(t.deadline).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
            ics += `BEGIN:VEVENT\nSUMMARY:${t.title}\nDESCRIPTION:${t.description || ""}\nDTSTART:${dt}\nDTEND:${dt}\nEND:VEVENT\n`;
        });
        ics += "END:VCALENDAR";
        const blob = new Blob([ics], { type: "text/calendar" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${project?.title || "Projet"}.ics`;
        link.click();
    }

    const calculateCompletionRate = () => {
        if (project?.status === 'termine') return 100
        if (!tasks.length) return 0
        const done = tasks.filter(t => t.status === 'termine').length
        return Math.round((done / tasks.length) * 100)
    }

    const taskStats = [
        { label: 'Total', value: tasks.length, color: 'bg-white text-gray-900 border-gray-100' },
        { label: 'Terminées', value: tasks.filter(t => t.status === 'termine').length, color: 'bg-green-50 text-green-700 border-green-100' },
        { label: 'En retard', value: tasks.filter(t => t.is_overdue).length, color: 'bg-red-50 text-red-700 border-red-100' },
        { label: 'Taux', value: `${calculateCompletionRate()}%`, color: 'bg-primary-50 text-primary-700 border-primary-100' },
    ]

    if (loading && !project) {
        return <div className="flex justify-center py-32"><div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" /></div>
    }

    return (
        <div className="animate-fade-in">
            {/* Header section with Glass Effect */}
            <div className="glass-panel rounded-3xl p-8 mb-8 border-none relative overflow-hidden">
                <div className="relative z-10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <div className="flex items-center flex-wrap gap-3 mb-3">
                                <h1 className="text-4xl font-black text-gray-900 tracking-tighter leading-none">{project?.title}</h1>
                                <span className={`badge ${project?.status === 'termine' ? 'badge-green' : project?.status === 'annule' ? 'badge-red' : 'badge-blue'}`}>
                                    {project?.status?.replace('_', ' ') || 'en attente'}
                                </span>
                            </div>
                            {project?.description && <p className="text-gray-500 font-medium text-lg max-w-2xl leading-snug">{project.description}</p>}
                            
                            {isCreator && (
                                <div className="mt-6 flex items-center gap-4">
                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Cycle de vie du projet :</span>
                                    <div className="relative inline-block group">
                                        <select 
                                            value={project?.status || 'en_attente'} 
                                            onChange={e => handleProjectStatusChange(e.target.value)}
                                            className="appearance-none bg-primary-50 border border-primary-100 rounded-full px-6 py-2 text-xs font-black text-primary-700 focus:ring-4 focus:ring-primary-100 cursor-pointer pr-10 hover:bg-primary-100 transition-all shadow-inner uppercase tracking-wider"
                                        >
                                            <option value="en_attente">En attente</option>
                                            <option value="en_cours">En cours</option>
                                            <option value="termine">Terminé</option>
                                            <option value="annule">Annulé</option>
                                        </select>
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-primary-600 text-xs">▼</div>
                                    </div>
                                </div>
                            )}
                        </div>
                        {isCreator && (
                            <div className="flex items-center gap-3 self-end md:self-center">
                                <button onClick={exportToCal} className="btn-secondary group shadow-sm bg-white border-gray-100 hover:bg-gray-50 font-bold px-6">
                                    iCal
                                </button>
                                <button onClick={() => setShowForm(true)} className="btn-primary shadow-xl shadow-primary-200 px-8 font-black uppercase tracking-wider">
                                    + Nouvelle tâche
                                </button>
                                <button onClick={() => setShowMemberForm(true)} className="btn-secondary bg-primary-50 border-primary-100 text-primary-700 hover:bg-primary-100 p-2 font-black" title="Gérer les membres">
                                    Membres
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                {/* Decorative blob */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary-100/50 rounded-full -mr-32 -mt-32 blur-3xl" />
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-amber-100/30 rounded-full -ml-16 -mb-16 blur-2xl" />
            </div>

            {/* Premium Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                {taskStats.map((stat, i) => (
                    <div key={i} className={`card ${stat.color} border transition-all hover:translate-y-[-4px] overflow-hidden relative group`}>
                        <div className="relative z-10 text-center">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50 mb-2">{stat.label}</p>
                            <p className="text-4xl font-black">{stat.value}</p>
                        </div>
                        <div className="absolute inset-0 bg-white/50 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                    </div>
                ))}
            </div>

            {/* Modern Global Progress */}
            <div className="card mb-10 overflow-hidden relative border-none shadow-2xl bg-[#1a3a6e] text-white p-10">
                <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
                    <div className="relative shrink-0 flex items-center justify-center">
                        <svg className="w-32 h-32 transform -rotate-90">
                            <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/10" />
                            <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="8" fill="transparent" 
                                strokeDasharray={364.4}
                                strokeDashoffset={364.4 - (364.4 * taskStats[3].value.replace('%','')) / 100}
                                className="text-esmt-gold transition-all duration-1000 ease-out"
                            />
                        </svg>
                        <span className="absolute text-2xl font-black">{taskStats[3].value}</span>
                    </div>
                    <div className="flex-1">
                        <h3 className="text-2xl font-black mb-2 flex items-center gap-3">
                            Maîtrise du projet
                            <span className="text-[10px] bg-esmt-gold text-white px-2 py-1 rounded-full uppercase tracking-widest font-black">En temps réel</span>
                        </h3>
                        <p className="text-white/70 font-medium mb-6">Félicitations ! Le projet avance conformément aux objectifs ESMT. Continuez ainsi pour garantir l'excellence académique.</p>
                    </div>
                </div>
                {/* Decorative mesh */}
                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }} />
            </div>


            {/* Members */}
            {members.length > 0 && (
                <div className="card mb-6 bg-slate-50 border-none">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Membres du projet</h3>
                    <div className="flex flex-wrap gap-2">
                        {members.map(m => (
                            <div key={m.id} className="flex items-center gap-2 bg-white px-3 py-2 rounded-full shadow-sm border border-slate-100">
                                <img src={m.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(m.full_name)}&size=32&background=1d4ed8&color=fff`}
                                    alt="" className="w-6 h-6 rounded-full" />
                                <span className="text-xs font-bold text-slate-700">{m.full_name}</span>
                                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${m.role === 'professeur' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                                    {m.role}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Global Search */}
            <div className="mb-6">
                <div className="relative">
                    <input 
                        type="text"
                        placeholder="Rechercher une tâche par titre ou description..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full bg-white border border-gray-100 rounded-xl py-3 pl-12 pr-4 shadow-sm focus:ring-2 focus:ring-primary-100 focus:border-primary-300 outline-none transition-all font-medium text-sm"
                    />
                    {searchQuery && (
                        <button 
                            onClick={() => setSearchQuery('')}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500 transition"
                        >
                            ✕
                        </button>
                    )}
                </div>
            </div>

            {/* Filters & tasks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <span className="text-xs font-black text-gray-400 uppercase tracking-wider">Statut</span>
                    <div className="flex gap-2">
                        {[
                            { key: 'all', label: 'Tous' },
                            { key: 'a_faire', label: 'À faire' },
                            { key: 'en_cours', label: 'En cours' },
                            { key: 'termine', label: 'Terminé' },
                        ].map(({ key, label }) => (
                            <button key={key} onClick={() => setStatusFilter(key)}
                                className={`px-3 py-1.5 text-xs rounded-lg font-bold transition-all ${statusFilter === key ? 'bg-primary-600 text-white shadow-md' : 'bg-white text-gray-500 border border-gray-100 hover:bg-gray-50'
                                    }`}>
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="flex items-center gap-3 md:justify-end">
                    <span className="text-xs font-black text-gray-400 uppercase tracking-wider">Assignation</span>
                    <select
                        value={userFilter}
                        onChange={e => setUserFilter(e.target.value)}
                        className="text-xs font-bold border border-gray-100 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-primary-100"
                    >
                        <option value="all">Tous les membres</option>
                        {members.map(m => (
                            <option key={m.id} value={m.id}>{m.full_name}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="space-y-4">
                {filteredTasks.length === 0 ? (
                    <div className="text-center py-20 card border-dashed border-2 bg-transparent text-gray-400">
                        <p className="text-lg font-medium">Aucune tâche trouvée</p>
                        <p className="text-sm">Modifiez vos filtres ou ajoutez une nouvelle tâche.</p>
                    </div>
                ) : (
                    filteredTasks.map(task => (
                        <TaskCard key={task.id} task={task} currentUser={user}
                            project={project} onUpdate={handleUpdateTask} onDelete={handleDeleteTask} />
                    ))
                )}
            </div>

            {/* Create task modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl animate-slide-up">
                        <h2 className="text-xl font-bold text-gray-900 mb-6">Nouvelle tâche</h2>
                        <form onSubmit={handleCreateTask} className="space-y-4">
                            <div>
                                <label className="label">Titre *</label>
                                <input type="text" required value={form.title}
                                    onChange={e => setForm({ ...form, title: e.target.value })}
                                    className="input" placeholder="Description courte de la tâche" />
                            </div>
                            <div>
                                <label className="label">Description</label>
                                <textarea rows={2} value={form.description}
                                    onChange={e => setForm({ ...form, description: e.target.value })}
                                    className="input resize-none" placeholder="Détails optionnels..." />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="label">Date limite *</label>
                                    <input type="datetime-local" required value={form.deadline}
                                        onChange={e => setForm({ ...form, deadline: e.target.value })}
                                        className="input" />
                                </div>
                                <div>
                                    <label className="label">Statut</label>
                                    <select value={form.status}
                                        onChange={e => setForm({ ...form, status: e.target.value })}
                                        className="input">
                                        <option value="a_faire">À faire</option>
                                        <option value="en_cours">En cours</option>
                                        <option value="termine">Terminé</option>
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="label">Assigner à</label>
                                <select value={form.assigned_to}
                                    onChange={e => setForm({ ...form, assigned_to: e.target.value })}
                                    className="input">
                                    <option value="">— Non assigné —</option>
                                    {allUsers.filter(u => u.role === 'etudiant').map(u => (
                                        <option key={u.id} value={u.id}>{u.full_name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">
                                    Annuler
                                </button>
                                <button type="submit" disabled={saving} className="btn-primary flex-1">
                                    {saving ? 'Création...' : 'Créer la tâche'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Add member modal */}
            {showMemberForm && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl animate-slide-up">
                        <h2 className="text-xl font-bold text-gray-900 mb-6">Ajouter un membre</h2>
                        <form onSubmit={handleAddMember} className="space-y-4">
                            <div>
                                <label className="label">Sélectionner un utilisateur</label>
                                <select value={memberUserId}
                                    onChange={e => setMemberUserId(e.target.value)}
                                    required
                                    className="input">
                                    <option value="">— Choisir —</option>
                                    {allUsers.filter(u => !members.find(m => m.id === u.id)).map(u => (
                                        <option key={u.id} value={u.id}>
                                            {u.full_name} ({u.role})
                                        </option>
                                    ))}
                                </select>
                                <p className="text-[10px] text-gray-400 mt-2">
                                    Seuls les utilisateurs qui ne sont pas encore membres sont affichés.
                                </p>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setShowMemberForm(false)} className="btn-secondary flex-1">
                                    Annuler
                                </button>
                                <button type="submit" disabled={saving} className="btn-primary flex-1">
                                    {saving ? 'Ajout...' : 'Ajouter au projet'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
