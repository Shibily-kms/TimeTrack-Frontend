import React, { useEffect, useState } from 'react'
import { useLocation, useNavigate, Outlet } from 'react-router-dom'
import './my-account.scss'
import { getDummyProfileImagePath, getUserProfileImagePath } from '../../../assets/javascript/find-helpers';
import { useSelector } from 'react-redux'
import Modal from '../../../components/common/modal/Modal'
import ImagePreviewModal from '../../../components/common/modal/ImagePreviewModal'

const MyAccount = ({ setPageHead }) => {
    const navigate = useNavigate()
    const { user } = useSelector((state) => state.userAuth)
    const [modal, setModal] = useState({ status: false })
    const fullName = `${user?.first_name || ''} ${user?.last_name || ''}`.trim()
    const userProfileImage = getUserProfileImagePath(user?.last_name || fullName, user?.profile_image, 'medium');
    const location = useLocation();
    const lastPath = location.pathname.split('/').filter(Boolean).pop();

    const openFullPreview = () => {
        setModal({
            status: true,
            title: fullName || 'Profile Photo',
            width: '520px',
            content: <ImagePreviewModal name={user?.last_name || fullName} profileImage={user?.profile_image} />
        })
    }

    useEffect(() => {

        if (!['profile', 'your-device', 'security-privacy', 'origin-access'].includes(lastPath)) {
            navigate('/my-account/profile')
        }

        setPageHead({ title: '' })

        // eslint-disable-next-line
    }, [])

    return (
        <div className="my-account-div">
            <Modal modal={modal} setModal={setModal} />
            <div className="profile-div">
                <div className="image-section-div">
                    <div className="image-div">
                        <img
                            src={userProfileImage}
                            alt="Profile"
                            onClick={openFullPreview}
                            title="Click to view full photo"
                            style={{ cursor: 'pointer', objectFit: 'cover' }}
                            onError={(e) => {
                                e.currentTarget.src = getDummyProfileImagePath(user?.last_name || fullName)
                            }}
                        />
                    </div>
                </div>
                <div className="name-section">
                    <h2>{user?.first_name + ' ' + user?.last_name}</h2>
                    <p>{user?.designation}</p>
                </div>
                <div className="sub-menu-div">
                    <div className={lastPath === 'profile' ? "item-div active-item" : 'item-div'} onClick={() => navigate('/my-account/profile')}>
                        <p>Profile</p>
                        <span></span>
                    </div>
                    <div className={lastPath === 'your-device' ? "item-div active-item" : 'item-div'} onClick={() => navigate('/my-account/your-device')}>
                        <p>Your Devices</p>
                        <span></span>
                    </div>
                    <div className={lastPath === 'security-privacy' ? "item-div active-item" : 'item-div'} onClick={() => navigate('/my-account/security-privacy')}>
                        <p>Security & Privacy</p>
                        <span></span>
                    </div>
                </div>
            </div>
            <div className="list-details-div">
                <Outlet />
            </div>
        </div>
    )
}

export default MyAccount