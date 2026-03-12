import { Navigate, Outlet } from 'react-router-dom'
import { useSelector } from 'react-redux'

export default function RoleProtectedRoute({ allowedRoles }) {
    const { user, isAuthenticated, loading } = useSelector(s => s.auth)

    if (loading) {
        return <div className="flex justify-center py-32"><div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" /></div>
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />
    }

    if (!allowedRoles.includes(user?.role)) {
        return <Navigate to="/dashboard" replace />
    }

    return <Outlet />
}
