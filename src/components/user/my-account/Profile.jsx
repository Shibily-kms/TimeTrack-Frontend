import React, { useEffect, useState } from 'react'
import './style.scss'
import { ttSv2Axios } from '../../../config/axios';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from '../../../redux/features/user/systemSlice';
import SpinWithMessage from '../../common/spinners/SpinWithMessage';
import { findAgeFromDate } from '../../../assets/javascript/find-helpers';
import {
    TbCalendarSmile, TbGenderBigender, TbCalendarPlus, TbClockPlay, TbArrowForwardUpDouble, TbCash,
    TbSettingsAutomation
} from "react-icons/tb";
import SingleButton from '../../common/buttons/SingleButton';
import { getTimeFromSecond } from '../../../assets/javascript/date-helper';
import Badge from '../../common/badge/Badge';
import { MdOutlineAlternateEmail, MdOutlineNumbers } from "react-icons/md";
import { PiDropBold } from "react-icons/pi";
import Modal from '../../common/modal/Modal';
import SingleContact from '../my-account-sub/SingleContact';
import { StaffMobileNumbers, StaffRelativeContact } from '../../common/staff-contacts/StaffContacts';
import { useNavigate } from 'react-router-dom';
import ProfileStatusSemi from '../profile-status/ProfileStatusSemi';
import { convertAmount } from '../../../assets/javascript/formate-helper';

const Profile = () => {
    const [loading, setLoading] = useState('fetch')
    const [userData, setUserData] = useState({})
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const { user } = useSelector((state) => state.userAuth)
    const [modal, setModal] = useState({ status: false })

    useEffect(() => {
        setLoading('fetch')
        ttSv2Axios.get(`/worker/account/${user?.acc_id}?profession=Yes`).then((response) => {
            setUserData(response.data)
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

    const renderPhoneVerification = (field, title) => {
        const contact = userData?.[field]
        if (!contact?.number) return null
        const channels = [
            { key: 'sms', label: 'SMS', verified: contact.verified },
            { key: 'whatsapp', label: 'WhatsApp', verified: contact.wa_verified }
        ].filter((channel) => !channel.verified)
        if (!channels.length) return null

        return (
            <div className="staff-phone-actions">
                {channels.map((channel) => (
                    <SingleButton key={channel.key} name={'Verify via ' + channel.label} type="button" classNames="sm btn-primary"
                        onClick={() => openModal('Verify ' + title.toLowerCase() + ' via ' + channel.label,
                            <SingleContact key={field + '-' + channel.key} label={field} contact={contact} channel={channel.key}
                                setModal={setModal} setUserData={setUserData} />
                        )} />
                ))}
            </div>
        )
    }

    return (
        <>
            <Modal modal={modal} setModal={setModal} />
            {loading === 'fetch'
                ? <SpinWithMessage load fullView />
                : <div className="sub-account-div profile-comp-div">
                    {user?.profile_status !== 100 &&
                        <div style={{ marginBottom: '20px' }}>
                            <ProfileStatusSemi />
                        </div>}
                    {/* Basic Info */}
                    <div className="listCard2-div" id='basic_info'>
                        <div className="listCard2-head-div">
                            <div className="title-section">
                                <h3>Basic Info</h3>
                                <p className='desc'>Your personal information</p>
                            </div>
                        </div>
                        <div className="listCard2listing-div">
                            <div className="listCard2-listing">
                                <div className="listing-icon">
                                    <TbCalendarSmile />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Date of Birth</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{new Date(userData?.dob).toDateString()} {userData?.dob && `(${findAgeFromDate(userData?.dob)} age)`}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="listCard2-listing">
                                <div className="listing-icon">
                                    <TbGenderBigender />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Gender</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{userData?.gender || 'Prefer not to say'}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="listCard2-listing">
                                <div className="listing-icon">
                                    <PiDropBold />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Blood Group</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{userData?.blood_group ? `${userData?.blood_group}ve` : 'Nill'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Profession Info */}
                    <div className="listCard2-div" id='profession_info'>
                        <div className="listCard2-head-div">
                            <div className="title-section">
                                <h3>Profession Info</h3>
                                <p className='desc'>Your profession information</p>
                            </div>
                            <div className="right-section">

                            </div>
                        </div>
                        <div className="listCard2listing-div">
                            <div className="listCard2-listing">
                                <div className="listing-icon">
                                    <MdOutlineNumbers />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Staff ID</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{userData?.sid || 'Nill'}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="listCard2-listing">
                                <div className="listing-icon">
                                    <TbCalendarPlus />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Join Date</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{new Date(userData?.join_date).toDateString() || 'Nill'}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="listCard2-listing">
                                <div className="listing-icon">
                                    <TbSettingsAutomation />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Work mode</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{userData?.e_type} / {userData?.work_mode}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="listCard2-listing">
                                <div className="listing-icon">
                                    <TbClockPlay />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Working Time</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{userData?.current_working_days} Days, {getTimeFromSecond(userData?.current_working_time || 0) || 'No Times'}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="listCard2-listing">
                                <div className="listing-icon">
                                    <TbArrowForwardUpDouble />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Carry forward</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{getTimeFromSecond(userData?.balance_CF || 0) || 'No times'}</p>
                                    </div>
                                </div>
                            </div>
                            {userData?.current_salary ? <div className="listCard2-listing">
                                <div className="listing-icon">
                                    <TbCash />
                                </div>
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Salary</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{userData?.current_salary || 'No Salary'} INR</p>
                                        {userData?.current_salary && <span className='link'>{convertAmount(Number(userData?.current_salary) * '12')} / Annual</span>}
                                    </div>
                                </div>
                            </div> : ''}
                        </div>
                    </div>

                    <StaffMobileNumbers data={userData} actionFor={renderPhoneVerification} />
                    <StaffRelativeContact contacts={userData.relative_contacts} contact={userData.relative_contact} />
                    <div className="listCard2-div">
                        <div className="listCard2-head-div"><h3>Email address</h3></div>
                        <div className="listCard2-listing">
                            <div className="listing-icon"><MdOutlineAlternateEmail /></div>
                            <div className="listing-item"><p>{userData?.email_address?.mail || 'Not set'}</p></div>
                        </div>
                    </div>
                    {/* Address */}
                    <div className="listCard2-div" id='your_address'>
                        <div className="listCard2-head-div">
                            <div className="title-section">
                                <h3>Your Address</h3>
                                <p className='desc'>Manage address associated with Alliance</p>
                            </div>
                        </div>
                        <div className="listCard2listing-div">
                            <div className="listCard2-listing">
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Address, Place</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{userData?.address?.address} House, {userData?.address?.place}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <div className="listCard2-listing">
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>Post Office, Pin</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>P.O {userData?.address?.post} - {userData?.address?.pin_code}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="listCard2-listing">
                                <div className="listing-item">
                                    <div className="listing-label">
                                        <p>District, State</p>
                                    </div>
                                    <div className="listing-value">
                                        <p>{userData?.address?.district} ,{userData?.address?.state}, {userData?.address?.country}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>}
        </>
    )
}

export default Profile
