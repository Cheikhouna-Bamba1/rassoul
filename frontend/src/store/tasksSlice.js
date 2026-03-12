import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../api/axios'

export const fetchTasks = createAsyncThunk('tasks/fetchAll', async (params = {}, { rejectWithValue }) => {
    try {
        const query = new URLSearchParams(params).toString()
        const res = await api.get(`/tasks/${query ? '?' + query : ''}`)
        return res.data.results || res.data
    } catch (err) {
        return rejectWithValue(err.response?.data)
    }
})

export const createTask = createAsyncThunk('tasks/create', async (data, { rejectWithValue }) => {
    try {
        const res = await api.post('/tasks/', data)
        return res.data
    } catch (err) {
        return rejectWithValue(err.response?.data)
    }
})

export const updateTask = createAsyncThunk('tasks/update', async ({ id, data }, { rejectWithValue }) => {
    try {
        const res = await api.patch(`/tasks/${id}/`, data)
        return res.data
    } catch (err) {
        return rejectWithValue(err.response?.data)
    }
})

export const deleteTask = createAsyncThunk('tasks/delete', async (id, { rejectWithValue }) => {
    try {
        await api.delete(`/tasks/${id}/`)
        return id
    } catch (err) {
        return rejectWithValue(err.response?.data)
    }
})

const tasksSlice = createSlice({
    name: 'tasks',
    initialState: {
        list: [],
        loading: false,
        error: null,
    },
    reducers: {
        clearTaskError(state) { state.error = null },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchTasks.pending, (s) => { s.loading = true })
            .addCase(fetchTasks.fulfilled, (s, a) => { s.loading = false; s.list = a.payload })
            .addCase(fetchTasks.rejected, (s, a) => { s.loading = false; s.error = a.payload })
            .addCase(createTask.fulfilled, (s, a) => { s.list.push(a.payload) })
            .addCase(updateTask.fulfilled, (s, a) => {
                const idx = s.list.findIndex(t => t.id === a.payload.id)
                if (idx !== -1) s.list[idx] = a.payload
            })
            .addCase(deleteTask.fulfilled, (s, a) => {
                s.list = s.list.filter(t => t.id !== a.payload)
            })
    },
})

export const { clearTaskError } = tasksSlice.actions
export default tasksSlice.reducer
