import React from 'react'
import './profile-card.scss'
import { getDummyProfileImagePath, getUserProfileImagePath } from '../../../assets/javascript/find-helpers';

const ProfileCard = ({ full_name, description, rightContent, profile_image }) => {

    const userProfileImage = getUserProfileImagePath(full_name, profile_image, 'small');

    return (
        <div className="profile-card-dash-div">
            <div className="left-div">
                <div className="image-div">
                    <img
                        src={userProfileImage}
                        alt='Profile'
                        onError={(e) => {
                            e.currentTarget.src = getDummyProfileImagePath(full_name);
                        }}
                    />
                </div>
                <div className="name-div">
                    <h4>{full_name}</h4>
                    <p>{description}</p>
                </div>
            </div>
            <div className="right-div">
                {rightContent}
            </div>
        </div>
    )
}

export default ProfileCard