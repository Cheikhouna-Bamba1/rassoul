import { useState, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { updateProfile } from '../store/authSlice'
import { toast } from 'react-toastify'

export default function ProfilePage() {
    const dispatch = useDispatch()
    const { user } = useSelector(s => s.auth)
    const [form, setForm] = useState({
        first_name: user?.first_name || '',
        last_name: user?.last_name || '',
        bio: user?.bio || '',
        email: user?.email || '',
        password: '',
        password2: '',
    })
    const [saving, setSaving] = useState(false)
    const [avatarPreview, setAvatarPreview] = useState(null)
    const fileRef = useRef()

    const avatarSrc = avatarPreview
        || user?.avatar_url
        || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.full_name || 'U')}&background=1d4ed8&color=fff&size=128`

    const handleAvatarChange = e => {
        const file = e.target.files[0]
        if (file) setAvatarPreview(URL.createObjectURL(file))
    }

    const handleSubmit = async e => {
        e.preventDefault()
        if (form.password && form.password !== form.password2) {
            toast.error('Les mots de passe ne correspondent pas.')
            return
        }
        if (form.password && form.password.length < 8) {
            toast.error('Le mot de passe doit contenir au moins 8 caractères.')
            return
        }
        setSaving(true)
        const fd = new FormData()
        fd.append('first_name', form.first_name)
        fd.append('last_name', form.last_name)
        fd.append('bio', form.bio)
        if (form.email && form.email !== user?.email) fd.append('email', form.email)
        if (form.password) fd.append('password', form.password)
        if (fileRef.current?.files[0]) fd.append('avatar', fileRef.current.files[0])
        const result = await dispatch(updateProfile(fd))
        setSaving(false)
        if (updateProfile.fulfilled.match(result)) {
            toast.success('Profil mis à jour !')
            setForm(f => ({ ...f, password: '', password2: '' }))
        } else {
            toast.error('Erreur lors de la mise à jour.')
        }
    }

    return (
        <div className="max-w-2xl animate-fade-in">
            <div className="page-header">
                <h1 className="page-title">Mon Profil</h1>
                <p className="page-subtitle">Gérez vos informations personnelles.</p>
            </div>

            <div className="card">
                {/* Avatar section */}
                <div className="flex items-center gap-6 mb-8 pb-8 border-b border-gray-100">
                    <div className="relative">
                        <img src={avatarSrc} alt="avatar"
                            className="w-24 h-24 rounded-full object-cover ring-4 ring-primary-100 shadow-md" />
                        <button onClick={() => fileRef.current.click()}
                            className="absolute -bottom-1 -right-1 w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center shadow-md hover:bg-primary-700 transition text-sm">
                            Éditer
                        </button>
                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">{user?.full_name}</h2>
                        <span className={`inline-flex items-center gap-1 mt-1 px-3 py-1 rounded-full text-sm font-medium ${user?.role === 'professeur'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-blue-100 text-blue-800'
                            }`}>
                            {user?.role === 'professeur' ? 'Professeur' : 'Étudiant'}
                        </span>
                        <p className="text-gray-400 text-sm mt-1">{user?.email}</p>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="label">Prénom</label>
                            <input type="text" value={form.first_name}
                                onChange={e => setForm({ ...form, first_name: e.target.value })}
                                className="input" placeholder="Votre prénom" />
                        </div>
                        <div>
                            <label className="label">Nom</label>
                            <input type="text" value={form.last_name}
                                onChange={e => setForm({ ...form, last_name: e.target.value })}
                                className="input" placeholder="Votre nom" />
                        </div>
                    </div>

                    <div>
                        <label className="label">Email</label>
                        <input type="email" value={form.email}
                            onChange={e => setForm({ ...form, email: e.target.value })}
                            className="input" placeholder="votre@email.com" />
                    </div>

                    <div>
                        <label className="label">Bio / À propos</label>
                        <textarea rows={3} value={form.bio}
                            onChange={e => setForm({ ...form, bio: e.target.value })}
                            className="input resize-none"
                            placeholder="Décrivez-vous en quelques mots..." />
                    </div>

                    {/* Password change section */}
                    <div className="border-t border-gray-100 pt-5">
                        <p className="text-sm font-semibold text-gray-700 mb-4">
                            Changer le mot de passe <span className="text-gray-400 font-normal">(laisser vide pour ne pas modifier)</span>
                        </p>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="label">Nouveau mot de passe</label>
                                <input type="password" value={form.password}
                                    onChange={e => setForm({ ...form, password: e.target.value })}
                                    className="input" placeholder="••••••••" />
                            </div>
                            <div>
                                <label className="label">Confirmer</label>
                                <input type="password" value={form.password2}
                                    onChange={e => setForm({ ...form, password2: e.target.value })}
                                    className="input" placeholder="••••••••" />
                            </div>
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="bg-gray-50 rounded-xl p-4 grid grid-cols-2 gap-4">
                        <div className="text-center">
                            <p className="text-lg font-bold text-primary-600">{user?.username}</p>
                            <p className="text-xs text-gray-500 mt-0.5">Nom d'utilisateur</p>
                        </div>
                        <div className="text-center">
                            <p className="text-lg font-bold text-gray-800">
                                {new Date(user?.date_joined).getFullYear()}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">Membre depuis</p>
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button type="submit" disabled={saving} className="btn-primary px-8">
                            {saving ? 'Enregistrement...' : 'Sauvegarder'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
