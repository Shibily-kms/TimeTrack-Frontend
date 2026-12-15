import React, { useEffect, useState } from 'react'
import './single-contact.scss'
import NormalInput from '../../common/inputs/NormalInput'
import SingleButton from '../../common/buttons/SingleButton'
import { ttSv2Axios } from '../../../config/axios'
import { useDispatch } from 'react-redux'
import { toast } from '../../../redux/features/user/systemSlice'

const SingleContact = ({ label, contact, channel, setModal, setUserData }) => {
    const dispatch = useDispatch()
    const [sent, setSent] = useState(false)
    const [otp, setOtp] = useState('')
    const [loading, setLoading] = useState(false)
    const [cooldown, setCooldown] = useState(0)
    const channelLabel = channel === 'sms' ? 'SMS' : 'WhatsApp'

    useEffect(() => {
        if (!cooldown) return
        const timer = setTimeout(() => setCooldown(cooldown - 1), 1000)
        return () => clearTimeout(timer)
    }, [cooldown])

    const sendCode = async () => {
        if (loading || cooldown) return
        setLoading(true)
        try {
            await ttSv2Axios.post('/worker/contact/otp/request', {
                type: label,
                channel,
                expected: { country_code: contact.country_code, number: contact.number }
            })
            setOtp('')
            setSent(true)
            setCooldown(90)
        } catch (error) {
            dispatch(toast.push.error({ message: error.message }))
        } finally {
            setLoading(false)
        }
    }

    const verifyCode = async (event) => {
        event.preventDefault()
        if (!sent || loading || otp.length !== 6) return
        setLoading(true)
        try {
            const { data } = await ttSv2Axios.post('/worker/contact/otp/verify', { type: label, channel, otp })
            setUserData((state) => ({ ...state, [label]: { ...state[label], ...data.contact } }))
            setModal({ status: false })
        } catch (error) {
            dispatch(toast.push.error({ message: error.message }))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="single-contact-sub-div">
            <form onSubmit={verifyCode} style={{ display: 'grid', gap: '15px' }}>
                <p className="smallTD2">
                    {sent ? 'Enter the six-digit code sent by ' : 'Send a verification code by '}{channelLabel}
                    {' to '}+{String(contact.country_code || '91').replace(/^\++/, '')} {contact.number}.
                </p>
                {sent && (
                    <>
                        <NormalInput id="contact-verification-otp" name="otp" label="Verification code"
                            value={otp} onChangeFun={(event) => setOtp(event.target.value.replace(/\D/g, ''))}
                            minLength={6} maxLength={6} autoFocus />
                        <SingleButton name="Verify number" type="submit" classNames="lg btn-tertiary"
                            disabled={loading || otp.length !== 6} style={{ width: '100%' }} />
                    </>
                )}
                <SingleButton name={sent ? (cooldown ? 'Resend in ' + cooldown + 's' : 'Resend code') : 'Send code'}
                    type="button" classNames={sent ? 'sm btn-primary' : 'lg btn-tertiary'}
                    onClick={sendCode} disabled={loading || cooldown > 0} style={{ width: '100%' }} />
            </form>
        </div>
    )
}

export default SingleContact
