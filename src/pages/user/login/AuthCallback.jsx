import React, { useEffect, useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate, useSearchParams } from 'react-router-dom'
import PageLoading from '../../../components/common/spinners/PageLoading'
import SingleButton from '../../../components/common/buttons/SingleButton'
import { exchangePkceCallbackCode, startPkceSsoRedirect } from '../../../assets/javascript/auth-helper'
import { ttSv2Axios } from '../../../config/axios'
import { doLogin, setUser } from '../../../redux/features/user/authSlice'
import { toast } from '../../../redux/features/user/systemSlice'

function AuthCallback() {
    const [searchParams] = useSearchParams()
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const handledRef = useRef(false)
    const [errorMsg, setErrorMsg] = useState(null)

    useEffect(() => {
        if (handledRef.current) return
        handledRef.current = true

        const code = searchParams.get('code')
        const state = searchParams.get('state')
        const ssoError = searchParams.get('error_description') || searchParams.get('error')

        if (ssoError) {
            setErrorMsg(ssoError)
            return
        }

        if (!code) {
            startPkceSsoRedirect()
            return
        }

        ;(async () => {
            try {
                const { authData, returnTo } = await exchangePkceCallbackCode({ code, state })
                const sessionId = authData?.session?.session_id || null

                // Fetch TimeTrack HR initial profile using the new RS256 access token
                const initialRes = await ttSv2Axios.get('/worker/initial-info')
                const profile = initialRes?.data || {}

                dispatch(
                    doLogin({
                        DVC_ID: sessionId,
                        ACC_ID: profile.acc_id || null,
                        WORKER_UUID: authData?.worker?.worker_uuid || profile.worker_uuid || null
                    })
                )
                dispatch(
                    setUser({
                        ...profile,
                        worker_uuid: authData?.worker?.worker_uuid || profile.worker_uuid || null,
                        sid: authData?.worker?.sid || profile.sid || null,
                        session_id: sessionId,
                        dvc_id: sessionId
                    })
                )

                navigate(returnTo || '/?page=home', { replace: true })
            } catch (err) {
                const message =
                    err?.response?.data?.error?.message ||
                    err?.message ||
                    'Unable to complete Single Sign-On'
                setErrorMsg(message)
                dispatch(toast.push.error({ message }))
            }
        })()
        // eslint-disable-next-line
    }, [])

    if (errorMsg) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
                <div style={{ maxWidth: '400px', width: '100%', textAlign: 'center' }}>
                    <h3 style={{ marginBottom: '10px' }}>Sign-In Verification Failed</h3>
                    <p style={{ marginBottom: '20px', opacity: 0.8 }}>{errorMsg}</p>
                    <SingleButton
                        name={'Try Signing In Again'}
                        classNames={'lg btn-primary'}
                        style={{ width: '100%' }}
                        onClick={() => startPkceSsoRedirect({ returnTo: '/?page=home' })}
                    />
                </div>
            </div>
        )
    }

    return <PageLoading />
}

export default AuthCallback
