import { createSlice } from '@reduxjs/toolkit'

const initialState = {
    user: null,
    auth: null,
}

export const userAuthSlice = createSlice({
    name: 'userAuth',
    initialState,
    reducers: {
        setUser: (state, action) => {
            state.user = action.payload
        },
        doLogin: (state, action) => {
            state.auth = {
                DVC_ID: action.payload.DVC_ID || null,
                ACC_ID: action.payload.ACC_ID || null,
                WORKER_UUID: action.payload.WORKER_UUID || null,
            }
        },
        doLogOut: (state) => {
            state.user = null
            state.auth = {
                DVC_ID: null,
                ACC_ID: null,
                WORKER_UUID: null,
            }
        }
    }
})

export const { doLogOut, setUser, doLogin } = userAuthSlice.actions;
export default userAuthSlice.reducer
