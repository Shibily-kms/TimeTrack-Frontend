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
                                        <Badge text={'Enabled'} className={'success-not-fill'} />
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
