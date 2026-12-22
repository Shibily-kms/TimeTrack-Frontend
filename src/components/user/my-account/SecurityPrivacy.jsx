import React, { useEffect, useState } from 'react'
import './style.scss'
import { centralAuthAxios, ttSv2Axios } from '../../../config/axios';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from '../../../redux/features/user/systemSlice';
import SpinWithMessage from '../../common/spinners/SpinWithMessage';
import Badge from '../../common/badge/Badge';
import { MdArrowForward } from "react-icons/md";
import Modal from '../../common/modal/Modal';
import { useNavigate } from 'react-router-dom';
import { MdOutlinePassword } from "react-icons/md";
import { IoMdWarning } from "react-icons/io";
import ChangePassword from '../my-account-sub/ChangePassword';
import { RiLockPasswordFill } from 'react-icons/ri';
import ProfileStatusSemi from '../profile-status/ProfileStatusSemi';

const SecurityPrivacy = () => {
    const [loading, setLoading] = useState('fetch')
    const [userData, setUserData] = useState({})
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { user } = useSelector((state) => state.userAuth)
    const [modal, setModal] = useState({ status: false })

    useEffect(() => {
        setLoading('fetch')
        Promise.all([
            ttSv2Axios.get(`/worker/account/${user?.acc_id}`),
            centralAuthAxios.get('/me').catch(() => null)
        ]).then(([accRes, meRes]) => {
            const accData = accRes?.data || {}
            const meData = meRes?.data || {}
            setUserData({
                ...accData,
                last_tp_changed:
                    meData?.password_changed_at ||
                    accData?.last_tp_changed ||
                    meData?.activated_at ||
                    null,
                central_registered_mobile: meData?.registered_mobile || null
            })
            setLoading('')
        }).catch((error) => {
            dispatch(toast.push.error({ message: error.message }))
            navigate('/?page=home')
            setLoading('')
        })

        // eslint-disable-next-line
    }, [])

    const openModal = (title, content) => {
        setModal({ status: true, title, content })
    }

    const maskMobileNumber = (value) => {
        if (!value) return null
        if (typeof value === 'object') {
            const digits = String(value?.number || '').replace(/\D/g, '')
            if (!digits) return null
            const cc = String(value?.country_code || '91').replace(/^\++/, '')
            const visible = digits.slice(-4)
            const masked = '*'.repeat(Math.max(digits.length - 4, 4))
            return `+${cc} ${masked}${visible}`
        }
        const raw = String(value).trim()
        if (!raw) return null
        if (raw.includes('*')) return raw
        const digits = raw.replace(/\D/g, '')
        if (digits.length <= 4) return raw
        const hasPlus = raw.startsWith('+')
        const visible = digits.slice(-4)
        const ccLen = hasPlus && digits.length > 10 ? digits.length - 10 : 0
        if (ccLen > 0) {
            const cc = digits.slice(0, ccLen)
            const localLen = digits.length - ccLen
            return `+${cc} ${'*'.repeat(Math.max(localLen - 4, 4))}${visible}`
        }
        return `${'*'.repeat(Math.max(digits.length - 4, 4))}${visible}`
    }

    const otpMaskedNumber =
        maskMobileNumber(userData?.central_registered_mobile) ||
        maskMobileNumber(userData?.primary_number)

    return (
        <>
            <Modal modal={modal} setModal={setModal} />
            {loading === 'fetch'
                ? <SpinWithMessage load fullView />
                : <div className="sub-account-div profile-comp-div">
                    {/* How to sign in */}
                    <div className="listCard2-div">
                        <div className="listCard2-head-div">
                            <div className="title-section">
                                <h3>How to sign in</h3>
                                <p className='desc'>Ensure continuous access to your Account by keeping your information up to date.</p>
                            </div>
                            <div className="right-section">

                            </div>
                        </div>
                        <div className="listCard2listing-div">
                            <div className="listCard2-listing action-allow"
                                onClick={() => openModal('Password', <ChangePassword setModal={setModal} setUserData={setUserData} />)}>
                                <div className="listing-icon">
                                    <RiLockPasswordFill />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Password</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{userData?.last_tp_changed
                                            ? `Last changed at ${new Date(userData?.last_tp_changed).toDateString()}`
                                            : <Badge text={'Update credentials for security.'} icon={<IoMdWarning />} className={'warning-fill'} />}</p>
                                    </div>
                                </div>
                                <div className="listing-right">
                                    <MdArrowForward />
                                </div>
                            </div>
                            <div className="listCard2-listing">
                                <div className="listing-icon">
                                    <MdOutlinePassword />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>One-Time OTP (SMS & WhatsApp)</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{otpMaskedNumber || 'Enabled'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>

                    {user?.profile_status < 50 &&
                        <div style={{ marginBottom: '20px' }}>
                            <ProfileStatusSemi />
                        </div>}
                </div>}
        </>
    )
}

export default SecurityPrivacy
