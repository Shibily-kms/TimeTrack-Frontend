import React, { useEffect } from 'react'
import { hasActiveMemoryToken, silentRefreshAccessToken } from '../../../assets/javascript/auth-helper'

/**
 * Proactively rotates the in-memory 15-minute RS256 access token every 13 minutes
 * via Central Auth's HttpOnly refresh cookie (no tokens written to js-cookie).
 */
const RotateToken = () => {
    useEffect(() => {
        const interval = setInterval(() => {
            if (hasActiveMemoryToken()) {
                silentRefreshAccessToken()
            }
        }, 1000 * 60 * 13)

        return () => clearInterval(interval)
    }, [])

    return <div className='rotate_token'></div>
}

export default RotateToken
