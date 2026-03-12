import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchProjects, createProject, updateProject, deleteProject } from '../store/projectsSlice'
import { toast } from 'react-toastify'

const STATUS_COLORS = {
    a_faire: 'badge-amber',
    en_cours: 'badge-blue',
    termine: 'badge-green',
}

function ProgressRing({ rate }) {
    const color = rate === 100 ? '#16a34a' : rate >= 60 ? '#2563eb' : '#d97706'
    return (
        <div className="relative w-14 h-14 bg-white rounded-full p-1 shadow-inner">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#f3f4f6" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.9" fill="none" stroke={color} strokeWidth="3"
                    strokeDasharray={`${rate} 100`} strokeLinecap={rate > 0 ? "round" : "butt"} />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-gray-800">
                {rate}%
            </span>
        </div>
    )
}


export default function DashboardPage() {
    const dispatch = useDispatch()
    const { list: projects, loading } = useSelector(s => s.projects)
    const { user } = useSelector(s => s.auth)
    const [showModal, setShowModal] = useState(false)
    const [editProject, setEditProject] = useState(null) // null = create, object = edit
    const [filter, setFilter] = useState('all')
    const [searchQuery, setSearchQuery] = useState('')
    const [form, setForm] = useState({ title: '', description: '' })
    const [creating, setCreating] = useState(false)

    const openCreate = () => {
        setEditProject(null)
        setForm({ title: '', description: '' })
        setShowModal(true)
    }

    const openEdit = (project) => {
        setEditProject(project)
        setForm({ title: project.title, description: project.description || '' })
        setShowModal(true)
    }

    useEffect(() => { dispatch(fetchProjects()) }, [dispatch])

    const filtered = projects.filter(p => {
        const matchesType = filter === 'all' || (filter === 'myprojects' ? p.creator === user?.id : p.creator !== user?.id)
        const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                             (p.description || '').toLowerCase().includes(searchQuery.toLowerCase())
        return matchesType && matchesSearch
    })

    const stats = {
        total: projects.length,
        done: projects.filter(p => p.completion_rate === 100).length,
        tasks: projects.reduce((acc, p) => acc + (p.task_count || 0), 0),
    }

    const handleCreate = async e => {
        e.preventDefault()
        setCreating(true)
        let result
        if (editProject) {
            result = await dispatch(updateProject({ id: editProject.id, data: form }))
        } else {
            result = await dispatch(createProject(form))
        }
        setCreating(false)
        const action = editProject ? updateProject : createProject
        if (action.fulfilled.match(result)) {
            toast.success(editProject ? 'Projet modifié !' : 'Projet créé avec succès !')
            setShowModal(false)
            setForm({ title: '', description: '' })
            setEditProject(null)
        } else {
            toast.error('Erreur lors de l\'opération.')
        }
    }

    const handleDelete = async (id, title) => {
        if (!window.confirm(`Supprimer le projet "${title}" ?`)) return
        await dispatch(deleteProject(id))
        toast.success('Projet supprimé.')
    }

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="flex items-start justify-between mb-8">
                <div>
                    <h1 className="page-title">Tableau de bord</h1>
                    <p className="page-subtitle">Bonjour {user?.first_name}. Voici vos projets.</p>
                </div>
                <button onClick={openCreate} className="btn-primary shadow-md">
                    Nouveau projet
                </button>
            </div>

            {/* Stats cards */}
            <div className="grid grid-cols-3 gap-6 mb-8">
                {[
                    { label: 'Projets', value: stats.total, icon: '', color: 'bg-primary-50 text-primary-700' },
                    { label: 'Terminés', value: stats.done, icon: '', color: 'bg-green-50 text-green-700' },
                    { label: 'Tâches totales', value: stats.tasks, icon: '', color: 'bg-amber-50 text-amber-700' },
                ].map(({ label, value, icon, color }) => (
                    <div key={label} className="card">
                        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium mb-3 ${color}`}>
                            {icon} {label}
                        </div>
                        <p className="text-4xl font-bold text-gray-900">{value}</p>
                    </div>
                ))}
            </div>

            {/* Search Bar */}
            <div className="mb-6">
                <div className="relative group">
                    <input 
                        type="text"
                        placeholder="Rechercher un projet (titre, description)..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full bg-white border border-gray-100 rounded-2xl py-4 pl-12 pr-4 shadow-sm focus:ring-4 focus:ring-primary-50 focus:border-primary-300 outline-none transition-all font-medium"
                    />
                </div>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-3 mb-6">
                <span className="text-sm font-medium text-gray-500">Filtrer :</span>
                {[
                    { key: 'all', label: 'Tous' },
                    { key: 'myprojects', label: 'Mes projets' },
                    { key: 'memberprojects', label: 'Projets partagés' },
                ].map(({ key, label }) => (
                    <button key={key} onClick={() => setFilter(key)}
                        className={`px-4 py-1.5 text-sm rounded-full font-medium transition-all ${filter === key
                            ? 'bg-primary-600 text-white shadow-sm'
                            : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-300'
                            }`}>
                        {label}
                    </button>
                ))}
            </div>

            {/* Projects grid */}
            {loading ? (
                <div className="flex justify-center py-20">
                    <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-20 text-gray-400">
                    <p className="text-lg font-medium">Aucun projet trouvé</p>
                    <p className="text-sm mt-1">Créez votre premier projet pour commencer.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filtered.map(project => (
                        <div key={project.id} className="card-hover group relative">
                            {/* Creator badge */}
                            {(project.creator === user?.id || project.creator_detail?.id === user?.id) && (
                                <span className="absolute top-4 right-4 premium-tag shadow-sm">
                                    Créateur
                                </span>
                            )}
                            <div className="flex items-start gap-4 mb-4">
                                <ProgressRing rate={project.completion_rate || 0} />
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-bold text-gray-900 truncate leading-tight group-hover:text-primary-600 transition-colors uppercase tracking-tight text-sm">{project.title}</h3>
                                    <div className="flex flex-wrap items-center gap-2 mt-1">
                                        <span className={`badge ${project.status === 'termine' ? 'badge-green' : project.status === 'annule' ? 'badge-red' : 'badge-blue'}`}>
                                            {project.status?.replace('_', ' ') || 'en attente'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 text-xs text-gray-500 mb-4">
                                <span>Tâches: {project.task_count || 0}</span>
                                <span>Membres: {project.member_count || 0}</span>
                            </div>

                            <div className="progress-bar mb-4">
                                <div
                                    className="progress-bar-fill"
                                    style={{
                                        width: `${project.completion_rate || 0}%`,
                                        background: project.completion_rate === 100 ? '#16a34a' : '#2563eb'
                                    }}
                                />
                            </div>


                            <div className="flex items-center gap-2">
                                <Link to={`/projects/${project.id}`}
                                    className="btn-primary flex-1 text-center text-xs py-2">
                                    Voir les tâches
                                </Link>
                                {project.creator === user?.id && (
                                    <>
                                        <button onClick={() => openEdit(project)}
                                            className="btn-secondary text-xs py-2 px-3" title="Modifier">Modifier</button>
                                        <button onClick={() => handleDelete(project.id, project.title)}
                                            className="btn-danger text-xs py-2 px-3">Supprimer</button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create / Edit project modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl animate-slide-up">
                        <h2 className="text-xl font-bold text-gray-900 mb-6">
                            {editProject ? `Modifier « ${editProject.title} »` : 'Nouveau projet'}
                        </h2>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="label">Titre du projet *</label>
                                <input type="text" required value={form.title}
                                    onChange={e => setForm({ ...form, title: e.target.value })}
                                    className="input" placeholder="Ex: Développement Application Web" />
                            </div>
                            <div>
                                <label className="label">Description</label>
                                <textarea rows={3} value={form.description}
                                    onChange={e => setForm({ ...form, description: e.target.value })}
                                    className="input resize-none" placeholder="Décrivez l'objectif du projet..." />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => { setShowModal(false); setEditProject(null) }} className="btn-secondary flex-1">
                                    Annuler
                                </button>
                                <button type="submit" disabled={creating} className="btn-primary flex-1">
                                    {creating ? 'Enregistrement...' : (editProject ? 'Modifier' : 'Créer le projet')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
