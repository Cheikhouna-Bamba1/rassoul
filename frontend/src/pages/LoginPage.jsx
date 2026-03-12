import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { loginUser, clearError } from '../store/authSlice'
import { toast } from 'react-toastify'
import esmtLogo from '../assets/esmt-logo.png'
import esmtBuilding from '../assets/esmt-campus.png'

export default function LoginPage() {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { loading, error } = useSelector(s => s.auth)
    const [form, setForm] = useState({ email: '', password: '' })

    const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value })

    const handleSubmit = async e => {
        e.preventDefault()
        dispatch(clearError())
        const result = await dispatch(loginUser(form))
        if (loginUser.fulfilled.match(result)) {
            toast.success('Connexion réussie ! Bienvenue')
            navigate('/dashboard')
        } else {
            toast.error('Email ou mot de passe incorrect.')
        }
    }

    return (
        <div className="min-h-screen bg-cover bg-center flex items-center justify-center p-4 relative"
            style={{ backgroundImage: `url(${esmtBuilding})` }}>
            <div className="absolute inset-0 bg-primary-900/40 backdrop-blur-[1px]" />

            <div className="w-full max-w-md animate-slide-up relative z-10">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-24 h-24 bg-white rounded-3xl shadow-2xl mb-6 overflow-hidden p-3 border-4 border-white">
                        <img src={esmtLogo} alt="ESMT Logo" className="w-full h-full object-contain" />
                    </div>
                    <h1 className="text-5xl font-black text-white tracking-widest uppercase drop-shadow-lg">ESMT</h1>
                    <p className="text-white mt-3 font-bold text-xl drop-shadow-md">Espace de connexion</p>
                </div>

                {/* Card */}
                <div className="bg-white rounded-2xl p-8 border-t-8 border-green-600 shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-black text-gray-700 mb-1.5 uppercase tracking-wide">Adresse Email</label>
                            <input
                                type="email" name="email" required
                                value={form.email} onChange={handleChange}
                                placeholder="votre@esmt.sn"
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-black text-gray-700 mb-1.5 uppercase tracking-wide">Mot de passe</label>
                            <input
                                type="password" name="password" required
                                value={form.password} onChange={handleChange}
                                placeholder="••••••••"
                                className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all"
                            />
                        </div>

                        {error && (
                            <div className="bg-red-50 border-2 border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm font-bold">
                                {error.detail || 'Erreur de connexion. Veuillez réessayer.'}
                            </div>
                        )}

                        <button
                            type="submit" disabled={loading}
                            className="w-full py-4 bg-[#009640] hover:bg-[#007b34] text-white font-black text-xl rounded-xl transition-all duration-300 shadow-lg hover:shadow-green-500/30 disabled:opacity-60 flex items-center justify-center gap-3"
                        >
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                                    Chargement...
                                </>
                            ) : (
                                <>Connectez-vous</>
                            )}
                        </button>
                    </form>

                    <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                        <p className="text-gray-500 font-medium">
                            Nouveau membre ?{' '}
                            <Link to="/register" className="text-green-600 hover:text-green-700 font-bold underline decoration-2 underline-offset-4">
                                Créer un compte
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
