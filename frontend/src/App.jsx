import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { loadCurrentUser } from './store/authSlice'
import ProtectedRoute from './components/ProtectedRoute'
import RoleProtectedRoute from './components/RoleProtectedRoute'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import ProjectDetailPage from './pages/ProjectDetailPage'
import ProfilePage from './pages/ProfilePage'
import StatisticsPage from './pages/StatisticsPage'
import StudentManagementPage from './pages/StudentManagementPage'

export default function App() {
    const dispatch = useDispatch()
    const { isAuthenticated } = useSelector(s => s.auth)

    useEffect(() => {
        if (isAuthenticated) dispatch(loadCurrentUser())
    }, [dispatch, isAuthenticated])

    return (
        <Routes>
            {/* Public routes */}
            <Route path="/login" element={!isAuthenticated ? <LoginPage /> : <Navigate to="/dashboard" replace />} />
            <Route path="/register" element={!isAuthenticated ? <RegisterPage /> : <Navigate to="/dashboard" replace />} />

            {/* Protected routes */}
            <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/projects/:id" element={<ProjectDetailPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/statistics" element={<StatisticsPage />} />

                    {/* Professor only routes */}
                    <Route element={<RoleProtectedRoute allowedRoles={['professeur']} />}>
                        <Route path="/students" element={<StudentManagementPage />} />
                    </Route>
                </Route>
            </Route>

            {/* Default redirect */}
            <Route path="/" element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    )
}
