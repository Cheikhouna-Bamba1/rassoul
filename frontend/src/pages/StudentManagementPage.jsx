import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import api from '../api/axios'
import { toast } from 'react-toastify'

export default function StudentManagementPage() {
    const { user: currentUser } = useSelector(s => s.auth)
    const [students, setStudents] = useState([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [showModal, setShowModal] = useState(false)
    const [editingStudent, setEditingStudent] = useState(null)
    const [saving, setSaving] = useState(false)

    const [form, setForm] = useState({
        username: '',
        email: '',
        first_name: '',
        last_name: '',
        password: '',
        role: 'etudiant',
        bio: ''
    })

    const fetchStudents = async () => {
        setLoading(true)
        try {
            const res = await api.get('/users/')
            const data = res.data.results || res.data
            // Filter only students
            setStudents(data.filter(u => u.role === 'etudiant'))
        } catch (err) {
            toast.error('Erreur lors du chargement des étudiants.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchStudents()
    }, [])

    const handleOpenModal = (student = null) => {
        if (student) {
            setEditingStudent(student)
            setForm({
                username: student.username,
                email: student.email,
                first_name: student.first_name,
                last_name: student.last_name,
                password: '', // Don't show password
                role: 'etudiant',
                bio: student.bio || ''
            })
        } else {
            setEditingStudent(null)
            setForm({
                username: '',
                email: '',
                first_name: '',
                last_name: '',
                password: '',
                role: 'etudiant',
                bio: ''
            })
        }
        setShowModal(true)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setSaving(true)
        try {
            const payload = { ...form }
            if (!payload.password) delete payload.password

            if (editingStudent) {
                await api.patch(`/users/${editingStudent.id}/`, payload)
                toast.success('Étudiant mis à jour !')
            } else {
                await api.post('/users/', payload)
                toast.success('Étudiant créé avec succès !')
            }
            setShowModal(false)
            fetchStudents()
        } catch (err) {
            const msg = err.response?.data ? Object.values(err.response.data).flat()[0] : 'Une erreur est survenue.'
            toast.error(msg)
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (id, name) => {
        if (!window.confirm(`Voulez-vous vraiment supprimer le compte de ${name} ?`)) return
        try {
            await api.delete(`/users/${id}/`)
            toast.success('Compte supprimé.')
            fetchStudents()
        } catch (err) {
            toast.error('Erreur lors de la suppression.')
        }
    }

    const filtered = students.filter(s =>
        `${s.first_name} ${s.last_name} ${s.email}`.toLowerCase().includes(search.toLowerCase())
    )

    return (
        <div className="animate-fade-in">
            <div className="page-header flex justify-between items-end">
                <div>
                    <h1 className="page-title">Gestion des Étudiants</h1>
                    <p className="page-subtitle">Créez et gérez les comptes des étudiants de l'ESMT.</p>
                </div>
                <button onClick={() => handleOpenModal()} className="btn-primary">
                    + Nouvel Étudiant
                </button>
            </div>

            <div className="card mb-6">
                <input
                    type="text"
                    placeholder="Rechercher par nom ou email..."
                    className="input w-full md:w-96"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />
            </div>

            {loading ? (
                <div className="flex justify-center py-12">
                    <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-xl border border-dashed border-gray-300">
                    <p className="text-gray-400">Aucun étudiant trouvé.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtered.map(s => (
                        <div key={s.id} className="card flex items-center gap-4">
                            <img
                                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(s.first_name + ' ' + s.last_name)}&background=dbeafe&color=1e40af&bold=true`}
                                alt=""
                                className="w-12 h-12 rounded-full border-2 border-gray-100"
                            />
                            <div className="flex-1 min-w-0">
                                <p className="font-bold text-gray-900 truncate">{s.first_name} {s.last_name}</p>
                                <p className="text-xs text-gray-500 truncate">{s.email}</p>
                            </div>
                            <div className="flex gap-1">
                                <button onClick={() => handleOpenModal(s)} className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                                    Modifier
                                </button>
                                <button onClick={() => handleDelete(s.id, s.first_name + ' ' + s.last_name)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                                    Supprimer
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl animate-slide-up">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold text-gray-900">
                                {editingStudent ? "Modifier l'étudiant" : "Nouvel étudiant"}
                            </h2>
                            <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="label">Prénom *</label>
                                    <input type="text" required value={form.first_name}
                                        onChange={e => setForm({ ...form, first_name: e.target.value })}
                                        className="input" />
                                </div>
                                <div>
                                    <label className="label">Nom *</label>
                                    <input type="text" required value={form.last_name}
                                        onChange={e => setForm({ ...form, last_name: e.target.value })}
                                        className="input" />
                                </div>
                            </div>

                            <div>
                                <label className="label">Email *</label>
                                <input type="email" required value={form.email}
                                    onChange={e => setForm({ ...form, email: e.target.value, username: e.target.value })}
                                    className="input" />
                            </div>

                            <div>
                                <label className="label">Mot de passe {editingStudent && "(laisser vide pour ne pas changer)"}</label>
                                <input type="password" required={!editingStudent} value={form.password}
                                    onChange={e => setForm({ ...form, password: e.target.value })}
                                    className="input" placeholder={editingStudent ? "••••••••" : "Esmttask2026!"} />
                                {!editingStudent && <p className="text-[10px] text-gray-400 mt-1">Par défaut: Esmttask2026!</p>}
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">
                                    Annuler
                                </button>
                                <button type="submit" disabled={saving} className="btn-primary flex-1">
                                    {saving ? 'Enregistrement...' : editingStudent ? 'Mettre à jour' : 'Créer le compte'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
