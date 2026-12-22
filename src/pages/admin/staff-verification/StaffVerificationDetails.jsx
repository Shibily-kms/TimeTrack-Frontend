import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { FaCheck, FaExclamation } from 'react-icons/fa'
import { ttCv2Axios } from '../../../config/axios'
import { toast } from '../../../redux/features/user/systemSlice'
import SpinWithMessage from '../../../components/common/spinners/SpinWithMessage'
import SingleButton from '../../../components/common/buttons/SingleButton'
import Badge from '../../../components/common/badge/Badge'
import './staff-verification.scss'

const HR_SECTIONS = [
    {
        title: 'Personal Info',
        items: [
            { key: 'first_name', label: 'First name' },
            { key: 'last_name', label: 'Last name' },
            { key: 'dob', label: 'Date of birth' },
            { key: 'gender', label: 'Gender' },
            { key: 'blood_group', label: 'Blood group' },
        ],
    },
    {
        title: 'Contact Info',
        items: [
            { key: 'primary_number', label: 'Primary number (presence only)' },
            { key: 'email_address', label: 'Email address' },
            { key: 'emergency_contact', label: 'Emergency / relative contact (min 1)' },
        ],
    },
    {
        title: 'Address Info',
        items: [
            { key: 'address', label: 'Address' },
            { key: 'place', label: 'Place' },
            { key: 'pin_code', label: 'Pin / ZIP code' },
            { key: 'district', label: 'District' },
            { key: 'state', label: 'State' },
        ],
    },
    {
        title: 'Professional Info',
        items: [
            { key: 'designation', label: 'Designation' },
            { key: 'sid', label: 'Staff ID' },
            { key: 'salary', label: 'Monthly salary (0 or above)' },
            { key: 'working_days', label: 'Working days (1–31)' },
            { key: 'working_time', label: 'Working time (> 00:00)' },
            { key: 'join_date', label: 'Join date' },
            { key: 'work_mode', label: 'Work mode' },
            { key: 'e_type', label: 'Employment type' },
        ],
    },
]

const StaffVerificationDetails = ({ setPageHead }) => {
    const { staff_id } = useParams()
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const [loading, setLoading] = useState(true)
    const [data, setData] = useState(null)

    useEffect(() => {
        setPageHead?.({ title: 'Profile Verification Details' })
        setLoading(true)
        ttCv2Axios.get(`/worker/account/${staff_id}/profile-status`)
            .then((response) => {
                setData(response.data)
            })
            .catch((error) => {
                dispatch(toast.push.error({ message: error?.message || 'Failed to load verification details.' }))
            })
            .finally(() => setLoading(false))
        // eslint-disable-next-line
    }, [staff_id])

    if (loading) {
        return <SpinWithMessage load fullView />
    }

    const percent = Math.min(100, Math.max(0, Number(data?.percentage) || 0))
    const isComplete = percent >= 100
    const phoneVerification = data?.phone_verification

    return (
        <div className="staff-verification-page">
            <div className={`verification-summary-card ${isComplete ? 'complete' : 'pending'}`}>
                <div className="summary-top">
                    <div>
                        <h2>{isComplete ? 'HR Verification Complete' : 'HR Verification Incomplete'}</h2>
                        <p>
                            {isComplete
                                ? 'All 21 required HR fields are filled. App access can now be enabled.'
                                : `${data?.completed || 0} of ${data?.total || 21} required HR fields completed (${data?.pending || 0} missing). App access stays locked until 100%.`}
                        </p>
                    </div>
                    <div className="summary-percent">{percent}%</div>
                </div>
                <div className="summary-progress-track">
                    <div className="summary-progress-fill" style={{ width: `${percent}%` }} />
                </div>
                <div className="summary-actions">
                    <SingleButton
                        name="Back to Staff Profile"
                        classNames="btn-tertiary"
                        onClick={() => navigate(`/admin/staff-list/${staff_id}/profile`)}
                    />
                </div>
            </div>

            <div className="verification-sections-grid">
                {HR_SECTIONS.map((section) => (
                    <div className="verification-section-card" key={section.title}>
                        <h3>{section.title}</h3>
                        <div className="verification-list">
                            {section.items.map(({ key, label }) => {
                                const statusText = data?.report?.[key]
                                const ok = statusText === 'Ok'
                                return (
                                    <div className={`verification-row ${ok ? 'ok' : 'missing'}`} key={key}>
                                        <span className={`row-icon ${ok ? 'ok' : 'missing'}`}>
                                            {ok ? <FaCheck /> : <FaExclamation />}
                                        </span>
                                        <div className="row-content">
                                            <strong>{label}</strong>
                                            {!ok && <p>{statusText || 'Missing'}</p>}
                                        </div>
                                        <Badge
                                            text={ok ? 'Done' : 'Missing'}
                                            className={ok ? 'success-not-fill' : 'error-fill'}
                                        />
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                ))}
            </div>

            {phoneVerification && (
                <div className="verification-section-card phone-status-card">
                    <h3>User Phone Verification Status (Read-only)</h3>
                    <p className="section-note">
                        Completed by the staff member via SMS and WhatsApp OTP after login. This does not block HR 100% or enabling app access.
                    </p>
                    <div className="phone-status-grid">
                        {[
                            { key: 'primary_number', label: 'Primary Number' },
                            { key: 'secondary_number', label: 'Secondary Number' },
                            { key: 'official_number', label: 'Official Number' },
                        ].map(({ key, label }) => {
                            const info = phoneVerification[key]
                            if (!info?.present) return null
                            return (
                                <div className="phone-status-item" key={key}>
                                    <strong>{label}</strong>
                                    <span className="phone-num">+{info.country_code} {info.number}</span>
                                    <div className="phone-badges">
                                        <Badge
                                            text={info.sms_verified ? 'SMS Verified' : 'SMS Pending'}
                                            className={info.sms_verified ? 'success-not-fill' : 'warning-not-fill'}
                                        />
                                        <Badge
                                            text={info.wa_verified ? 'WhatsApp Verified' : 'WhatsApp Pending'}
                                            className={info.wa_verified ? 'success-not-fill' : 'warning-not-fill'}
                                        />
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}

export default StaffVerificationDetails
