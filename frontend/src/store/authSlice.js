import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../api/axios'
import axios from 'axios'

// ── Thunks ──────────────────────────────────────────────

export const loginUser = createAsyncThunk(
    'auth/login',
    async ({ email, password }, { rejectWithValue }) => {
        try {
            const res = await axios.post('/api/auth/token/', { email, password })
            localStorage.setItem('access_token', res.data.access)
            localStorage.setItem('refresh_token', res.data.refresh)
            // Fetch user profile
            const meRes = await api.get('/users/me/', {
                headers: { Authorization: `Bearer ${res.data.access}` }
            })
            return meRes.data
        } catch (err) {
            return rejectWithValue(err.response?.data || { detail: 'Connexion échouée.' })
        }
    }
)

export const registerUser = createAsyncThunk(
    'auth/register',
    async (userData, { rejectWithValue }) => {
        try {
            const res = await axios.post('/api/auth/register/', userData)
            return res.data
        } catch (err) {
            return rejectWithValue(err.response?.data || { detail: 'Inscription échouée.' })
        }
    }
)

export const loadCurrentUser = createAsyncThunk(
    'auth/loadCurrentUser',
    async (_, { rejectWithValue }) => {
        try {
            const res = await api.get('/users/me/')
            return res.data
        } catch {
            return rejectWithValue(null)
        }
    }
)

export const updateProfile = createAsyncThunk(
    'auth/updateProfile',
    async (formData, { rejectWithValue }) => {
        try {
            const res = await api.patch('/users/me/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })
            return res.data
        } catch (err) {
            return rejectWithValue(err.response?.data)
        }
    }
)

// ── Slice ──────────────────────────────────────────────

const authSlice = createSlice({
    name: 'auth',
    initialState: {
        user: null,
        isAuthenticated: !!localStorage.getItem('access_token'),
        loading: false,
        error: null,
    },
    reducers: {
        logout(state) {
            state.user = null
            state.isAuthenticated = false
            localStorage.removeItem('access_token')
            localStorage.removeItem('refresh_token')
        },
        clearError(state) {
            state.error = null
        },
    },
    extraReducers: (builder) => {
        builder
            // Login
            .addCase(loginUser.pending, (state) => { state.loading = true; state.error = null })
            .addCase(loginUser.fulfilled, (state, action) => {
                state.loading = false
                state.isAuthenticated = true
                state.user = action.payload
            })
            .addCase(loginUser.rejected, (state, action) => {
                state.loading = false
                state.error = action.payload
            })
            // Register
            .addCase(registerUser.pending, (state) => { state.loading = true; state.error = null })
            .addCase(registerUser.fulfilled, (state) => { state.loading = false })
            .addCase(registerUser.rejected, (state, action) => {
                state.loading = false
                state.error = action.payload
            })
            // Load user
            .addCase(loadCurrentUser.fulfilled, (state, action) => {
                state.user = action.payload
                state.isAuthenticated = true
            })
            .addCase(loadCurrentUser.rejected, (state) => {
                state.isAuthenticated = false
            })
            // Update profile
            .addCase(updateProfile.fulfilled, (state, action) => {
                state.user = action.payload
            })
    },
})

export const { logout, clearError } = authSlice.actions
export default authSlice.reducer
