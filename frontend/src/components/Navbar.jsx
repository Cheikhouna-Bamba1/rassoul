import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../store/authSlice'
import esmtLogo from '../assets/esmt-logo.png'

const NAV_ITEMS = [
    { to: '/dashboard', label: 'Tableau de bord', icon: '' },
    { to: '/statistics', label: 'Statistiques', icon: '' },
    { to: '/profile', label: 'Mon Profil', icon: '' },
]

export default function Navbar() {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const location = useLocation()
    const { user } = useSelector(s => s.auth)

    const handleLogout = () => {
        dispatch(logout())
        navigate('/login')
    }

    if (!user) return null

    return (
        <nav
            className="fixed left-0 top-0 h-full w-64 bg-primary-900 text-white flex flex-col shadow-2xl z-50"
            style={{ backgroundColor: '#1e3a8a' }}
        >
            {/* Logo */}
            <div className="p-8 border-b border-primary-800/50">
                <Link to="/dashboard" className="flex items-center gap-3 group">
                    <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center p-1.5 shadow-lg group-hover:scale-105 transition-transform">
                        <img src={esmtLogo} alt="ESMT Logo" className="w-full h-full object-contain" />
                    </div>
                    <div>
                        <p className="font-extrabold text-2xl leading-none tracking-tight text-white">ESMT</p>
                    </div>
                </Link>
            </div>

            {/* User Profile Summary */}
            <div className="p-6 bg-primary-800/30">
                <div className="flex items-center gap-3">
                    <img
                        src={user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.full_name)}&background=1d4ed8&color=fff`}
                        alt=""
                        className="w-10 h-10 rounded-full border-2 border-primary-700"
                    />
                    <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm truncate">{user.full_name}</p>
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider mt-1 ${user.role === 'professeur'
                            ? 'bg-esmt-gold text-white'
                            : 'bg-blue-700 text-blue-200'
                            }`}>
                            {user.role === 'professeur' ? 'Professeur' : 'Étudiant'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Navigation Links */}
            <div className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
                <p className="px-4 text-[10px] font-bold text-primary-500 uppercase tracking-widest mb-4">Menu Principal</p>
                {(() => {
                    const items = [...NAV_ITEMS]
                    if (user.role === 'professeur') {
                        items.splice(1, 0, { to: '/students', label: 'Gestion Étudiants', icon: '' })
                    }
                    return items.map((item) => {
                        const isActive = location.pathname === item.to
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${isActive
                                    ? 'bg-primary-700 text-white shadow-md'
                                    : 'text-blue-200 hover:bg-primary-800 hover:text-white'
                                    }`}
                            >
                                <span className="text-lg">{item.icon}</span>
                                <span>{item.label}</span>
                            </Link>
                        )
                    })
                })()}
            </div>

            {/* Logout */}
            <div className="p-4 border-t border-primary-800/50">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-blue-200 hover:bg-red-500/20 hover:text-red-300 transition-all duration-150"
                >
                    Déconnexion
                </button>
            </div>
        </nav>
    )
}
