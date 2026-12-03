import React, { useEffect, Suspense, lazy } from 'react'
import { Routes, Route } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { connection } from './redux/features/user/systemSlice'
import PageLoading from './components/common/spinners/PageLoading'
import Master from './Master'
import Cookies from 'js-cookie'
import { startPkceSsoRedirect } from './assets/javascript/auth-helper'

const AuthCallback = lazy(() => import('./pages/user/login/AuthCallback'))

function SsoRedirectEntry({ targetScreen = '/sso/authorize' }) {
  useEffect(() => {
    startPkceSsoRedirect({ targetScreen })
  }, [targetScreen])

  return <PageLoading />
}

function App() {
  const dispatch = useDispatch()
  const { theme } = useSelector((state) => state.systemInfo)

  // Theme and Network
  useEffect(() => {
    dispatch(connection(navigator.onLine))
    const root = document.documentElement

    const handleOnline = () => {
      dispatch(connection(true))
    }

    const handleOffline = () => {
      dispatch(connection(false))
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    const cookieOptions = {
      secure: window.location.protocol === 'https:',
      sameSite: 'Lax',
      path: '/',
      expires: new Date(new Date().setMonth(new Date().getMonth() + 6))
    }

    if (theme === 'os-default') {
      root.className = 'os-default'
      Cookies.set('color_mode', 'os-default', cookieOptions)
    } else if (theme === 'dark') {
      root.className = 'dark'
      Cookies.set('color_mode', 'dark', cookieOptions)
    } else {
      root.className = 'light'
      Cookies.set('color_mode', 'light', cookieOptions)
    }

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
    // eslint-disable-next-line
  }, [])

  return (
    <div className="App">
      <Suspense fallback={<PageLoading />}>
        <Routes>
          {/* Central Auth PKCE SSO Callback & Entry Redirects */}
          <Route path='/auth/callback' element={<AuthCallback />} />
          <Route path='/auth/sign-in' element={<SsoRedirectEntry targetScreen='/sso/authorize' />} />
          <Route path='/auth/forgot-password' element={<SsoRedirectEntry targetScreen='/forgot-password' />} />
          <Route path='/auth/setup-new-password' element={<SsoRedirectEntry targetScreen='/forgot-password' />} />

          {/* Application Routes */}
          <Route element={<Master />} path='/*' />
        </Routes>
      </Suspense>
    </div>
  )
}

export default App
