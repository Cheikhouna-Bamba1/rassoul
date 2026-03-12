import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { registerUser } from '../store/authSlice'
import { toast } from 'react-toastify'
import esmtLogo from '../assets/esmt-logo.png'
import esmtBuilding from '../assets/esmt-campus.png'

export default function RegisterPage() {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { loading } = useSelector(s => s.auth)
    const [form, setForm] = useState({
        username: '', email: '', first_name: '', last_name: '',
        password: '', password2: '', role: 'etudiant'
    })
    const [errors, setErrors] = useState({})

    const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

    const handleSubmit = async e => {
        e.preventDefault()
        setErrors({})
        const result = await dispatch(registerUser(form))
        if (registerUser.fulfilled.match(result)) {
            toast.success('Compte créé avec succès ! Connectez-vous.')
            navigate('/login')
        } else {
            setErrors(result.payload || {})
            toast.error('Veuillez corriger les erreurs.')
        }
    }

    const inputClass = "w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all font-medium"

    return (
        <div className="min-h-screen bg-cover bg-center flex items-center justify-center p-4 relative"
            style={{ backgroundImage: `url(${esmtBuilding})` }}>
            <div className="absolute inset-0 bg-primary-900/40 backdrop-blur-[1px]" />

            <div className="w-full max-w-lg animate-slide-up relative z-10">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-24 h-24 bg-white rounded-3xl shadow-2xl mb-6 overflow-hidden p-3 border-4 border-white">
                        <img src={esmtLogo} alt="ESMT Logo" className="w-full h-full object-contain" />
                    </div>
                    <h1 className="text-5xl font-black text-white tracking-widest uppercase drop-shadow-lg">ESMT</h1>
                    <p className="text-white mt-3 font-bold text-xl drop-shadow-md">Création de compte</p>
                </div>

                <div className="bg-white rounded-2xl p-8 border-t-8 border-green-600 shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-black text-gray-700 mb-1 uppercase tracking-wide">Prénom *</label>
                                <input type="text" name="first_name" required value={form.first_name}
                                    onChange={handleChange} placeholder="Aminata" className={inputClass} />
                                {errors.first_name && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.first_name}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-black text-gray-700 mb-1 uppercase tracking-wide">Nom *</label>
                                <input type="text" name="last_name" required value={form.last_name}
                                    onChange={handleChange} placeholder="Fall" className={inputClass} />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-black text-gray-700 mb-1 uppercase tracking-wide">Nom d'utilisateur *</label>
                            <input type="text" name="username" required value={form.username}
                                onChange={handleChange} placeholder="aminata_fall" className={inputClass} />
                            {errors.username && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.username[0]}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-black text-gray-700 mb-1 uppercase tracking-wide">Email Professionnel *</label>
                            <input type="email" name="email" required value={form.email}
                                onChange={handleChange} placeholder="aminata@esmt.sn" className={inputClass} />
                            {errors.email && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.email[0]}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-black text-gray-700 mb-1 uppercase tracking-wide">Votre Rôle *</label>
                            <select name="role" value={form.role} onChange={handleChange}
                                className={`${inputClass} bg-gray-50 cursor-pointer`}>
                                <option value="etudiant">Étudiant</option>
                                <option value="professeur">Professeur</option>
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-black text-gray-700 mb-1 uppercase tracking-wide">Mot de passe *</label>
                                <input type="password" name="password" required value={form.password}
                                    onChange={handleChange} placeholder="••••••••" className={inputClass} />
                                {errors.password && <p className="text-red-500 text-[10px] mt-1 font-bold">{errors.password[0]}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-black text-gray-700 mb-1 uppercase tracking-wide">Confirmer *</label>
                                <input type="password" name="password2" required value={form.password2}
                                    onChange={handleChange} placeholder="••••••••" className={inputClass} />
                            </div>
                        </div>

                        <button type="submit" disabled={loading}
                            className="w-full py-4 bg-[#009640] hover:bg-[#007b34] text-white font-black text-xl rounded-xl transition-all duration-300 shadow-lg hover:shadow-green-500/30 disabled:opacity-60 mt-4 flex items-center justify-center gap-3">
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                                    Création...
                                </>
                            ) : "Finaliser l'inscription"}
                        </button>
                    </form>

                    <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                        <p className="text-gray-500 font-medium">
                            Déjà inscrit ?{' '}
                            <Link to="/login" className="text-green-600 hover:text-green-700 font-bold underline decoration-2 underline-offset-4">
                                Se connecter
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
