import axios from 'axios'
import {
    CENTRAL_AUTH_API_URL,
    clearMemorySession,
    ensureCentralCsrfToken,
    getAccessToken,
    silentRefreshAccessToken,
    startPkceSsoRedirect
} from '../assets/javascript/auth-helper'

export const baseUrl = 'http://localhost'
const ttServer = (process.env.REACT_APP_API_TIMETRACK_SERVER || `${baseUrl}:8000`).replace(/\/$/, '')
const cnServer = (process.env.REACT_APP_API_CONTROLNEX_SERVER || `${baseUrl}:8004`).replace(/\/$/, '')
const slServer = (process.env.REACT_APP_API_SALES_SERVER || `${baseUrl}:8008`).replace(/\/$/, '')
const vfServer = (process.env.REACT_APP_API_SERVICE_SERVER || `${baseUrl}:8009`).replace(/\/$/, '')

const apiHeaders = { 'Content-Type': 'application/json' }

//* Base Setup
const baseSetup = {
    recallAxios: axios.create({ headers: apiHeaders }),
    userAxios: axios.create({ baseURL: `${ttServer}/`, headers: apiHeaders }),
    adminAxios: axios.create({ baseURL: `${ttServer}/admin/`, headers: apiHeaders }),

    //? v2.1
    ttSv2Axios: axios.create({ baseURL: `${ttServer}/s/v2/`, headers: apiHeaders }),
    ttCv2Axios: axios.create({ baseURL: `${ttServer}/c/v2/`, headers: apiHeaders }),
    cnPv2Axios: axios.create({ baseURL: `${cnServer}/p/v2/`, headers: apiHeaders, timeout: 60000 }),
    slUv1Axios: axios.create({ baseURL: `${slServer}/u/v1/`, headers: apiHeaders }),
    vfPv1Axios: axios.create({ baseURL: `${vfServer}/p/v1/`, headers: apiHeaders }),

    //? Central Auth v1 (/v1/auth/*)
    centralAuthAxios: axios.create({
        baseURL: `${CENTRAL_AUTH_API_URL}/v1/auth/`,
        withCredentials: true,
        headers: {
            ...apiHeaders,
            'X-Client-Platform': 'WEB',
            'X-Auth-Token-Delivery': 'cookie'
        }
    })
}

//* Response and Request Config Functions
const doSignOut = () => {
    clearMemorySession()
    if (!window.location.pathname.startsWith('/auth/callback')) {
        startPkceSsoRedirect()
    }
}

const handleTokenError = async (originalRequest) => {
    originalRequest._retry = true

    try {
        const refreshed = await silentRefreshAccessToken()
        if (refreshed?.access_token) {
            originalRequest.headers['Authorization'] = `Bearer ${refreshed.access_token}`
            return baseSetup.recallAxios(originalRequest)
        }
        doSignOut()
        return Promise.reject({ message: 'Session expired. Redirecting to sign in.' })
    } catch (err) {
        doSignOut()
        return Promise.reject({ message: 'Session expired. Redirecting to sign in.' })
    }
}

const requestConfigFunction = async (config) => {
    const userToken = getAccessToken()
    if (userToken) {
        config.headers['Authorization'] = `Bearer ${userToken}`
    }

    if (
        config.withCredentials &&
        config.method &&
        !['get', 'head', 'options'].includes(config.method.toLowerCase())
    ) {
        const csrf = await ensureCentralCsrfToken()
        if (csrf) {
            config.headers['X-CSRF-Token'] = csrf
        }
    }

    if (!config.timeout) {
        config.timeout = 10000
    }
    return config
}

const requestErrorFunction = (error) => {
    return Promise.reject(error)
}

const responseConfigFunction = (response) => {
    return response.data
}

const responseErrorFunction = async (error) => {
    const originalRequest = error.config

    if (error.response) {
        // Token expiration handling via Central Auth refresh rotation
        if (error.response.status === 401 && originalRequest && !originalRequest._retry) {
            return await handleTokenError(originalRequest)
        }

        if (error.response.status === 401) {
            doSignOut()
            return Promise.reject({
                message: error.response.data?.error?.message || error.response.data?.message || 'Unauthorized'
            })
        }

        if (error.code === 'ECONNABORTED') {
            return Promise.reject({
                ...error.response.data,
                message: 'Connection timed out, please check your network.'
            })
        }

        const errMessage =
            error.response.data?.error?.message ||
            error.response.data?.message ||
            'Client error occurred.'

        return Promise.reject({ ...error.response.data, message: errMessage })
    } else if (error.request) {
        return Promise.reject({ message: 'No network connection.' })
    } else {
        return Promise.reject({ message: 'An unknown error occurred.' })
    }
}

//* API interceptors
Object.values(baseSetup).forEach((instance) => {
    instance.interceptors.request.use(requestConfigFunction, requestErrorFunction)
    instance.interceptors.response.use(responseConfigFunction, responseErrorFunction)
})

export const {
    userAxios,
    adminAxios,
    ttSv2Axios,
    ttCv2Axios,
    cnPv2Axios,
    slUv1Axios,
    vfPv1Axios,
    centralAuthAxios
} = baseSetup
