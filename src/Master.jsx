import React, { useEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Admin from './routes/Admin'
import User from './routes/User'
import QrCodeView from './pages/admin/qr-code-view/QrCodeView'
import Scanner from './pages/user/scanner/Scanner'
import PageLoading from './components/common/spinners/PageLoading'
import { ttSv2Axios } from './config/axios'
import { doLogin, doLogOut, setUser } from './redux/features/user/authSlice'
import { useDispatch } from 'react-redux'
import RotateToken from './components/common/rotateToken/RotateToken'
import {
    clearLegacyCookies,
    getCurrentSessionId,
    hasActiveMemoryToken,
    silentRefreshAccessToken,
    startPkceSsoRedirect
} from './assets/javascript/auth-helper'

const Master = () => {
    const dispatch = useDispatch()
    const location = useLocation()
    const [bootstrapping, setBootstrapping] = useState(!hasActiveMemoryToken())

    // Public QR display route does not require worker sign-in
    const isPublicQrRoute = location.pathname === '/qr-code'

    useEffect(() => {
        clearLegacyCookies()

        if (isPublicQrRoute) {
            setBootstrapping(false)
            return
        }

        let mounted = true

        ;(async () => {
            try {
                if (!hasActiveMemoryToken()) {
                    const refreshed = await silentRefreshAccessToken()
                    if (!refreshed?.access_token) {
                        dispatch(doLogOut())
                        const returnTo = `${window.location.pathname}${window.location.search}`
                        await startPkceSsoRedirect({ returnTo })
                        return
                    }
                }

                const response = await ttSv2Axios.get('/worker/initial-info')
                const profile = response?.data || {}
                const sessionId = getCurrentSessionId()

                dispatch(
                    doLogin({
                        DVC_ID: sessionId,
                        ACC_ID: profile.acc_id || null,
                        WORKER_UUID: profile.worker_uuid || null
                    })
                )
                dispatch(
                    setUser({
                        ...profile,
                        session_id: sessionId,
                        dvc_id: sessionId || profile.dvc_id || null
                    })
                )
            } catch {
                dispatch(doLogOut())
                const returnTo = `${window.location.pathname}${window.location.search}`
                await startPkceSsoRedirect({ returnTo })
                return
            } finally {
                if (mounted) {
                    setBootstrapping(false)
                }
            }
        })()

        return () => {
            mounted = false
        }
        // eslint-disable-next-line
    }, [])

    if (bootstrapping) {
        return <PageLoading />
    }

    return (
        <>
            {!isPublicQrRoute && <RotateToken />}
            <Routes>
                {/* Without Header and Footer */}
                <Route path='/qr-code' element={<QrCodeView />} />
                <Route path='/scanner' element={<Scanner />} />

                {/* Main Root */}
                <Route element={<Admin />} path='/admin/*' />
                <Route element={<User />} path='/*' />
            </Routes>
        </>
    )
}

export default Master
