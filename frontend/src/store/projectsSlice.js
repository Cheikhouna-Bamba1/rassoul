import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../api/axios'

export const fetchProjects = createAsyncThunk('projects/fetchAll', async (_, { rejectWithValue }) => {
    try {
        const res = await api.get('/projects/')
        return res.data.results || res.data
    } catch (err) {
        return rejectWithValue(err.response?.data)
    }
})

export const fetchProjectDetail = createAsyncThunk('projects/fetchOne', async (id, { rejectWithValue }) => {
    try {
        const res = await api.get(`/projects/${id}/`)
        return res.data
    } catch (err) {
        return rejectWithValue(err.response?.data)
    }
})

export const createProject = createAsyncThunk('projects/create', async (data, { rejectWithValue }) => {
    try {
        const res = await api.post('/projects/', data)
        return res.data
    } catch (err) {
        return rejectWithValue(err.response?.data)
    }
})

export const updateProject = createAsyncThunk('projects/update', async ({ id, data }, { rejectWithValue }) => {
    try {
        const res = await api.patch(`/projects/${id}/`, data)
        return res.data
    } catch (err) {
        return rejectWithValue(err.response?.data)
    }
})

export const deleteProject = createAsyncThunk('projects/delete', async (id, { rejectWithValue }) => {
    try {
        await api.delete(`/projects/${id}/`)
        return id
    } catch (err) {
        return rejectWithValue(err.response?.data)
    }
})

export const addMember = createAsyncThunk('projects/addMember', async ({ projectId, userId }, { rejectWithValue }) => {
    try {
        const res = await api.post(`/projects/${projectId}/add_member/`, { user_id: userId })
        return { projectId, message: res.data.message }
    } catch (err) {
        return rejectWithValue(err.response?.data)
    }
})

const projectsSlice = createSlice({
    name: 'projects',
    initialState: {
        list: [],
        current: null,
        loading: false,
        error: null,
    },
    reducers: {
        clearCurrentProject(state) { state.current = null },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchProjects.pending, (s) => { s.loading = true })
            .addCase(fetchProjects.fulfilled, (s, a) => { s.loading = false; s.list = a.payload })
            .addCase(fetchProjects.rejected, (s, a) => { s.loading = false; s.error = a.payload })
            .addCase(fetchProjectDetail.pending, (s) => { s.loading = true })
            .addCase(fetchProjectDetail.fulfilled, (s, a) => { s.loading = false; s.current = a.payload })
            .addCase(fetchProjectDetail.rejected, (s, a) => { s.loading = false; s.error = a.payload })
            .addCase(createProject.fulfilled, (s, a) => { s.list.unshift(a.payload) })
            .addCase(updateProject.fulfilled, (s, a) => {
                const idx = s.list.findIndex(p => p.id === a.payload.id)
                if (idx !== -1) s.list[idx] = a.payload
                if (s.current?.id === a.payload.id) s.current = a.payload
            })
            .addCase(deleteProject.fulfilled, (s, a) => {
                s.list = s.list.filter(p => p.id !== a.payload)
            })
    },
})

export const { clearCurrentProject } = projectsSlice.actions
export default projectsSlice.reducer
