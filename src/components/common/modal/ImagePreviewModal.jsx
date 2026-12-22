import React from 'react';
import { getDummyProfileImagePath, getUserProfileImagePath } from '../../../assets/javascript/find-helpers';
import SingleButton from '../buttons/SingleButton';

const ImagePreviewModal = ({
    name,
    profileImage,
    canEdit = false,
    hasCustomImage = false,
    onChooseImage,
    onRemoveImage,
    removing = false,
}) => {
    const fullImage = getUserProfileImagePath(name, profileImage, 'full');

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '8px 0' }}>
            <img
                src={fullImage}
                alt={name || 'Profile'}
                onError={(e) => {
                    e.currentTarget.src = getDummyProfileImagePath(name);
                }}
                style={{
                    width: '100%',
                    maxWidth: '480px',
                    maxHeight: '70vh',
                    objectFit: 'contain',
                    borderRadius: '12px',
                    border: '1px solid var(--border-primary)',
                }}
            />

            {canEdit && (
                <div
                    style={{
                        width: '100%',
                        display: 'flex',
                        justifyContent: 'center',
                        gap: '10px',
                        paddingTop: '12px',
                        borderTop: '1px solid var(--border-primary)',
                    }}
                >
                    <SingleButton
                        type="button"
                        name="Choose image"
                        classNames="sm btn-primary"
                        onClick={onChooseImage}
                        disabled={removing}
                    />
                    {hasCustomImage && (
                        <SingleButton
                            type="button"
                            name="Remove image"
                            classNames="sm btn-danger"
                            onClick={onRemoveImage}
                            loading={removing}
                        />
                    )}
                </div>
            )}
        </div>
    );
};

export default ImagePreviewModal;
