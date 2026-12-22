import React, { useEffect, useRef, useState } from 'react';
import './profile-image-upload.scss';
import { useDispatch } from 'react-redux';
import { ttCv2Axios } from '../../../config/axios';
import { toast } from '../../../redux/features/user/systemSlice';
import SingleButton from '../../common/buttons/SingleButton';
import {
    getDummyProfileImagePath,
    getUserProfileImagePath,
} from '../../../assets/javascript/find-helpers';
import { createProfileImageVariants } from '../../../assets/javascript/image-resize-helper';

const PREVIEW_SIZE = 260;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const ProfileImageUploadModal = ({ staffId, staffName, staffFullName, currentImage, initialFile, onUpdated, setModal }) => {
    const dispatch = useDispatch();
    const fileInputRef = useRef(null);
    const dragRef = useRef(null);

    const [selectedSrc, setSelectedSrc] = useState('');
    const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [uploading, setUploading] = useState(false);
    const [statusText, setStatusText] = useState('');

    const loadSelectedFile = (file) => {
        if (!file) return;

        if (!ACCEPTED_TYPES.includes(file.type)) {
            dispatch(toast.push.error({ message: 'Please select a JPG, PNG, or WebP image.' }));
            return;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
            dispatch(toast.push.error({ message: 'Image size must be 10 MB or less.' }));
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        const probe = new Image();
        probe.onload = () => {
            setSelectedSrc((prev) => {
                if (prev && prev.startsWith('blob:')) {
                    URL.revokeObjectURL(prev);
                }
                return objectUrl;
            });
            setNaturalSize({ width: probe.naturalWidth, height: probe.naturalHeight });
            setZoom(1);
            setOffset({ x: 0, y: 0 });
        };
        probe.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            dispatch(toast.push.error({ message: 'Could not read the selected image.' }));
        };
        probe.src = objectUrl;
    };

    useEffect(() => {
        if (initialFile) {
            loadSelectedFile(initialFile);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialFile]);

    useEffect(() => {
        return () => {
            if (selectedSrc && selectedSrc.startsWith('blob:')) {
                URL.revokeObjectURL(selectedSrc);
            }
        };
    }, [selectedSrc]);

    const clampOffset = (nextOffset, nextZoom = zoom, dims = naturalSize) => {
        if (!dims.width || !dims.height) return { x: 0, y: 0 };
        const baseScale = Math.max(PREVIEW_SIZE / dims.width, PREVIEW_SIZE / dims.height);
        const effectiveScale = baseScale * Math.max(1, nextZoom);
        const maxX = Math.max(0, (dims.width * effectiveScale - PREVIEW_SIZE) / 2);
        const maxY = Math.max(0, (dims.height * effectiveScale - PREVIEW_SIZE) / 2);
        return {
            x: Math.min(maxX, Math.max(-maxX, nextOffset.x)),
            y: Math.min(maxY, Math.max(-maxY, nextOffset.y)),
        };
    };

    const handleFileSelect = (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        loadSelectedFile(file);
    };

    const handlePointerDown = (event) => {
        if (!selectedSrc) return;
        event.preventDefault();
        dragRef.current = {
            startX: event.clientX,
            startY: event.clientY,
            origX: offset.x,
            origY: offset.y,
        };
        event.currentTarget.setPointerCapture?.(event.pointerId);
    };

    const handlePointerMove = (event) => {
        if (!dragRef.current) return;
        const dx = event.clientX - dragRef.current.startX;
        const dy = event.clientY - dragRef.current.startY;
        setOffset(clampOffset({ x: dragRef.current.origX + dx, y: dragRef.current.origY + dy }));
    };

    const handlePointerUp = () => {
        dragRef.current = null;
    };

    const handleZoomChange = (event) => {
        const nextZoom = Number(event.target.value);
        setZoom(nextZoom);
        setOffset((prev) => clampOffset(prev, nextZoom));
    };

    const uploadToS3 = async (presignedUrl, blob, contentType) => {
        const response = await fetch(presignedUrl, {
            method: 'PUT',
            headers: {
                'Content-Type': contentType,
            },
            body: blob,
        });
        if (!response.ok) {
            throw new Error(`S3 upload failed (HTTP ${response.status})`);
        }
    };

    const handleUpload = async () => {
        if (!selectedSrc || uploading) return;
        setUploading(true);
        try {
            setStatusText('Processing image...');
            const { contentType, blobs } = await createProfileImageVariants({
                imageSrc: selectedSrc,
                zoom,
                offset,
                previewSize: PREVIEW_SIZE,
                watermarkName: staffFullName || staffName || '',
            });

            setStatusText('Preparing upload...');
            const presignRes = await ttCv2Axios.post(`/worker/account/${staffId}/profile-image/upload-url`, {
                content_type: contentType,
            });
            const uploads = presignRes?.data?.uploads;
            if (
                !uploads?.small?.upload_url ||
                !uploads?.medium?.upload_url ||
                !uploads?.full?.upload_url ||
                !uploads?.original?.upload_url
            ) {
                throw new Error('Invalid upload URL response from server');
            }

            setStatusText('Uploading...');
            await Promise.all([
                uploadToS3(uploads.small.upload_url, blobs.small, contentType),
                uploadToS3(uploads.medium.upload_url, blobs.medium, contentType),
                uploadToS3(uploads.full.upload_url, blobs.full, contentType),
                uploadToS3(uploads.original.upload_url, blobs.original, contentType),
            ]);

            setStatusText('Saving...');
            const saveRes = await ttCv2Axios.put(`/worker/account/${staffId}/profile-image`, {
                small: uploads.small.public_url,
                medium: uploads.medium.public_url,
                full: uploads.full.public_url,
                original: uploads.original.public_url,
            });

            onUpdated(saveRes?.data?.profile_image || null);
            dispatch(toast.push.success({ message: 'Profile image updated successfully.' }));
            setModal({ status: false });
        } catch (error) {
            dispatch(toast.push.error({ message: error?.message || 'Failed to upload profile image.' }));
        } finally {
            setUploading(false);
            setStatusText('');
        }
    };

    const getEditorImageStyle = () => {
        if (!naturalSize.width || !naturalSize.height) return {};
        const baseScale = Math.max(PREVIEW_SIZE / naturalSize.width, PREVIEW_SIZE / naturalSize.height);
        const effectiveScale = baseScale * zoom;
        return {
            width: `${naturalSize.width * effectiveScale}px`,
            height: `${naturalSize.height * effectiveScale}px`,
            transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
        };
    };

    const previewFallback = getUserProfileImagePath(staffName, currentImage, 'medium');

    return (
        <div className="profile-image-upload-modal">
            <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="file-input-hidden"
                onChange={handleFileSelect}
            />

            <div className="preview-stage">
                <div
                    className={`crop-viewport ${selectedSrc ? 'draggable' : ''}`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                >
                    {selectedSrc ? (
                        <>
                            <img src={selectedSrc} alt="Crop preview" style={getEditorImageStyle()} draggable={false} />
                            <div className="circle-guide" />
                        </>
                    ) : (
                        <img
                            src={previewFallback}
                            alt={staffName || 'Profile'}
                            className="current-preview-img"
                            onError={(e) => {
                                e.currentTarget.src = getDummyProfileImagePath(staffName);
                            }}
                        />
                    )}
                </div>

                {selectedSrc ? (
                    <>
                        <div className="zoom-control">
                            <span>Zoom</span>
                            <input
                                type="range"
                                min="1"
                                max="3"
                                step="0.02"
                                value={zoom}
                                onChange={handleZoomChange}
                            />
                            <span>{Math.round(zoom * 100)}%</span>
                        </div>
                        <p className="crop-hint">Drag to adjust position. Full photo gets your name (bottom-left) and logo &amp; timestamp (bottom-right).</p>
                    </>
                ) : (
                    <p className="crop-hint">Choose a JPG, PNG, or WebP photo.</p>
                )}

                {statusText && <p className="crop-hint">{statusText}</p>}
            </div>

            <div className="footer-actions">
                <div>
                    <SingleButton
                        type="button"
                        name="Change"
                        classNames="sm btn-tertiary"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                    />
                </div>
                <div className="right-group">
                    <SingleButton
                        type="button"
                        name="Cancel"
                        classNames="sm btn-gray"
                        onClick={() => setModal({ status: false })}
                        disabled={uploading}
                    />
                    <SingleButton
                        type="button"
                        name="Save"
                        classNames="sm btn-primary"
                        onClick={handleUpload}
                        loading={uploading}
                        disabled={!selectedSrc}
                    />
                </div>
            </div>
        </div>
    );
};

export default ProfileImageUploadModal;
