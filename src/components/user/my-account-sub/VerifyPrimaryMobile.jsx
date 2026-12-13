import React, { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { centralAuthAxios } from '../../../config/axios'
import { toast } from '../../../redux/features/user/systemSlice'
import NormalInput from '../../common/inputs/NormalInput'
import SingleButton from '../../common/buttons/SingleButton'

function VerifyPrimaryMobile({ onVerified }) {
    const dispatch = useDispatch()
    const [recipient, setRecipient] = useState('')
    const [otp, setOtp] = useState('')
    const [loading, setLoading] = useState(false)
    const [resendDelay, setResendDelay] = useState(0)

    useEffect(() => {
        if (!resendDelay) return
        const timer = setTimeout(() => setResendDelay(0), resendDelay * 1000)
        return () => clearTimeout(timer)
    }, [resendDelay])

    const sendCode = async () => {
        setLoading(true)
        try {
            const { data } = await centralAuthAxios.post('/me/mobile/otp/request')
            if (data.mobile_verified_at) {
                onVerified(data.mobile_verified_at)
                return
            }
            setRecipient(data.masked_mobile)
            setOtp('')
            setResendDelay(data.resend_cooldown_seconds)
        } catch (error) {
            dispatch(toast.push.error({ message: error.message }))
        } finally {
            setLoading(false)
        }
    }

    const verifyCode = async (event) => {
        event.preventDefault()
        if (loading || otp.length !== 6) return

        setLoading(true)
        try {
            const { data } = await centralAuthAxios.post('/me/mobile/otp/verify', { otp })
            onVerified(data.mobile_verified_at)
            dispatch(toast.push.success({ message: 'Primary number verified' }))
        } catch (error) {
            dispatch(toast.push.error({ message: error.message }))
        } finally {
            setLoading(false)
        }
    }

    return (
        <form onSubmit={verifyCode} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {recipient ? (
                <>
                    <p className="smallTD2">Enter the six-digit code sent to {recipient}.</p>
                    <NormalInput id="primary-mobile-otp" name="otp" label="Verification code" value={otp}
                        onChangeFun={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                        minLength={6} maxLength={6} autoFocus />
                    <SingleButton name="Verify number" type="submit" disabled={loading || otp.length !== 6}
                        classNames="lg btn-tertiary" style={{ width: '100%' }} />
                    <SingleButton name="Resend code" type="button" onClick={sendCode} disabled={loading || resendDelay > 0}
                        classNames="sm btn-primary" />
                </>
            ) : (
                <>
                    <p className="smallTD2">Send a verification code by SMS to your primary number.</p>
                    <SingleButton name={loading ? 'Sending code…' : 'Send code'} type="button" onClick={sendCode}
                        disabled={loading} classNames="lg btn-tertiary" style={{ width: '100%' }} />
                </>
            )}
        </form>
    )
}

export default VerifyPrimaryMobile
