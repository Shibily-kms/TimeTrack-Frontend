import React, { useEffect, useRef, useState } from 'react'
import './staff-profile.scss'
import { ttCv2Axios } from '../../../config/axios'
import { useNavigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from '../../../redux/features/user/systemSlice'
import SpinWithMessage from '../../../components/common/spinners/SpinWithMessage'
import { getTimeFromSecond } from '../../../assets/javascript/date-helper'
import SingleButton from '../../../components/common/buttons/SingleButton'
import { HiPlus } from 'react-icons/hi'
import { FaListCheck } from 'react-icons/fa6'
import AddEditTodo from '../../../components/user/add-edit-todo/AddEditTodo'
import TodoItem from '../../../components/user/todo-item/TodoItem'
import DeleteStaff from '../../../components/admin/models/DeleteStaff'
import Modal from '../../../components/common/modal/Modal'
import Badge from '../../../components/common/badge/Badge'
import { FaCheckCircle } from "react-icons/fa";
import { findAgeFromDate, getDummyProfileImagePath, getUserProfileImagePath, hasCustomProfileImage } from '../../../assets/javascript/find-helpers'
import { RiShieldStarLine } from 'react-icons/ri'
import EditStaff from '../../../components/admin/edit-staff/EditStaff'
import UpdatePrimaryMobile from '../../../components/admin/edit-staff/UpdatePrimaryMobile'
import EditStaffContact from '../../../components/admin/edit-staff/EditStaffContact'
import ProfileImageUploadModal from '../../../components/admin/edit-staff/ProfileImageUploadModal'
import ImagePreviewModal from '../../../components/common/modal/ImagePreviewModal'
import { setUser } from '../../../redux/features/user/authSlice'
import { StaffMobileNumbers, StaffRelativeContact } from '../../../components/common/staff-contacts/StaffContacts'
import { GrEdit } from 'react-icons/gr'
import { FiSettings } from "react-icons/fi";
import { GoTrash } from 'react-icons/go'
import { TbDeviceMobileOff, TbDeviceMobileCheck, TbRosetteDiscountCheckFilled, TbAlertTriangle } from 'react-icons/tb'

const APP_ACCESS_DISABLE_REASONS = [
  'No app role',
  'Temporary hold / Blocked',
  'Security concern',
  'Other',
]

const DisableAppAccessModal = ({ onCancel, onConfirm, submitting }) => {
  const [selectedReason, setSelectedReason] = useState(APP_ACCESS_DISABLE_REASONS[0])
  const [otherNote, setOtherNote] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const finalReason =
      selectedReason === 'Other' && otherNote.trim()
        ? `Other: ${otherNote.trim()}`
        : selectedReason
    onConfirm(finalReason)
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
      <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>
        This will immediately sign the staff member out of all Alliance applications. Their primary phone number will remain reserved.
      </p>
      <label style={{ display: 'grid', gap: '6px', fontSize: '13px', fontWeight: 500 }}>
        Reason
        <select
          value={selectedReason}
          onChange={(e) => setSelectedReason(e.target.value)}
          disabled={submitting}
          required
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: '8px',
            border: '1px solid #d0d5dd',
            fontSize: '14px',
            backgroundColor: '#fff',
          }}
        >
          {APP_ACCESS_DISABLE_REASONS.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </label>
      {selectedReason === 'Other' && (
        <label style={{ display: 'grid', gap: '6px', fontSize: '13px', fontWeight: 500 }}>
          Details (optional)
          <input
            type="text"
            value={otherNote}
            onChange={(e) => setOtherNote(e.target.value)}
            maxLength={200}
            placeholder="Enter reason details"
            disabled={submitting}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #d0d5dd',
              fontSize: '14px',
            }}
          />
        </label>
      )}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
        <SingleButton type="button" name="Cancel" classNames="btn-tertiary" onClick={onCancel} disabled={submitting} />
        <SingleButton type="submit" name="Disable app access" classNames="btn-danger" disabled={submitting} />
      </div>
    </form>
  )
}

const StaffProfile = ({ setPageHead }) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { staff_id } = useParams()
  const [data, setData] = useState({})
  const [loading, setLoading] = useState('fetch')
  const [modal, setModal] = useState({ status: false })
  const [todo, setTodo] = useState([])
  const [updatingAppAccess, setUpdatingAppAccess] = useState(false)
  const { user } = useSelector((state) => state.userAuth)
  const appAccessEnabled = data?.app_access_enabled !== false
  const profileCompletion = Math.min(100, Math.max(0, Number(data?.profile_status) || 0))
  const isProfileComplete = profileCompletion >= 100
  const canChangeAccess = !data?.delete && ['ACTIVE', 'PENDING'].includes(data?.auth_status) &&
    user?.allowed_origins?.includes('ttcr_stfAcc_write')
  const canEnableAppAccess = appAccessEnabled || isProfileComplete

  const updateAppAccess = async (nextEnabled, reason = null) => {
    if (updatingAppAccess) return
    setUpdatingAppAccess(true)
    try {
      const response = await ttCv2Axios.put(`/worker/account/${staff_id}/app-access`, {
        app_access_enabled: nextEnabled,
        ...(reason ? { reason } : {}),
      })
      setData((previous) => ({
        ...previous,
        auth_status: response.data.auth_status,
        app_access_enabled: response.data.app_access_enabled,
        app_access_reason: response.data.app_access_reason || null,
      }))
      dispatch(toast.push.success({
        message: response.data.needs_activation
          ? 'App access enabled. Staff member can now request an OTP to activate.'
          : response.message,
      }))
      setModal({ status: false })
    } catch (error) {
      dispatch(toast.push.error({ message: error.message }))
    } finally {
      setUpdatingAppAccess(false)
    }
  }

  const toggleAppAccess = () => {
    if (updatingAppAccess) return
    if (!appAccessEnabled && !isProfileComplete) {
      dispatch(toast.push.error({
        message: `Complete 100% profile verification (${profileCompletion}% now) before enabling app access.`
      }))
      return
    }
    if (appAccessEnabled) {
      setModal({
        status: true,
        title: 'Disable app access',
        width: '460px',
        content: (
          <DisableAppAccessModal
            submitting={updatingAppAccess}
            onCancel={() => setModal({ status: false })}
            onConfirm={(reason) => updateAppAccess(false, reason)}
          />
        ),
      })
      return
    }
    const message = 'Enable app access for this staff member? No OTP will be sent automatically — the staff member will request an OTP when activating their account.'
    if (window.confirm(message)) {
      updateAppAccess(true, null)
    }
  }

  const profileFileInputRef = useRef(null)
  const [removingImage, setRemovingImage] = useState(false)
  const canEditProfile = !data?.delete && user?.allowed_origins?.includes('ttcr_stfAcc_write')
  const staffFullName = `${data?.first_name || ''} ${data?.last_name || ''}`.trim()
  const staffProfileImage = getUserProfileImagePath(data?.last_name || staffFullName, data?.profile_image, 'medium')

  const handleProfileImageUpdated = (nextProfileImage) => {
    setData((previous) => ({ ...previous, profile_image: nextProfileImage }))
    if (String(user?.acc_id) === String(staff_id)) {
      dispatch(setUser({ ...user, profile_image: nextProfileImage }))
    }
  }

  const openFileChooser = () => {
    profileFileInputRef.current?.click()
  }

  const handleProfileFileSelected = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const acceptedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!acceptedTypes.includes(file.type)) {
      dispatch(toast.push.error({ message: 'Please select a JPG, PNG, or WebP image.' }))
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      dispatch(toast.push.error({ message: 'Image size must be 10 MB or less.' }))
      return
    }

    setModal({
      status: true,
      title: 'Adjust Profile Photo',
      width: '440px',
      content: (
        <ProfileImageUploadModal
          staffId={staff_id}
          staffName={data?.last_name || staffFullName}
          staffFullName={staffFullName}
          currentImage={data?.profile_image}
          initialFile={file}
          onUpdated={handleProfileImageUpdated}
          setModal={setModal}
        />
      ),
    })
  }

  const handleRemoveProfileImage = async () => {
    if (removingImage || !window.confirm('Remove this staff member’s profile image?')) return
    setRemovingImage(true)
    try {
      await ttCv2Axios.delete(`/worker/account/${staff_id}/profile-image`)
      handleProfileImageUpdated(null)
      dispatch(toast.push.success({ message: 'Profile image removed.' }))
      setModal({ status: false })
    } catch (error) {
      dispatch(toast.push.error({ message: error?.message || 'Failed to remove profile image.' }))
    } finally {
      setRemovingImage(false)
    }
  }

  const openFullImagePreview = () => {
    setModal({
      status: true,
      title: staffFullName || 'Profile Photo',
      width: '520px',
      content: (
        <ImagePreviewModal
          name={data?.last_name || staffFullName}
          profileImage={data?.profile_image}
          canEdit={canEditProfile}
          hasCustomImage={hasCustomProfileImage(data?.profile_image)}
          onChooseImage={openFileChooser}
          onRemoveImage={handleRemoveProfileImage}
          removing={removingImage}
        />
      ),
    })
  }

  const openContactEditor = (field, label, contact, relativeType = 'primary') => {
    const onSave = (changes) => {
      setData((previous) => ({ ...previous, ...changes }))
      setModal({ status: false })
    }
    const content = field === 'primary_number'
      ? <UpdatePrimaryMobile staffId={staff_id} currentPrimary={contact} setData={setData} setModal={setModal} />
      : <EditStaffContact staffId={staff_id} field={field} label={label} contact={contact} relativeType={relativeType} onSave={onSave} />
    setModal({ status: true, title: (contact?.number || contact?.name ? 'Update ' : 'Add ') + label.toLowerCase(), content })
  }

  const openWorkModal = (data) => {
    setModal({
      status: true, content: <AddEditTodo setModal={setModal} withData={data ? true : false} updateData={data} admin={true} staff_id={staff_id}
        setData={setTodo} />, title: "Task"
    })
  }

  const scrollTo = (id) => {
    const section = document.getElementById(id);
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };


  useEffect(() => {
    setLoading('fetch')
    ttCv2Axios.get(`/worker/account/${staff_id}?profession=yes`).then((response) => {
      setData(response.data)
      setPageHead({ title: `${response.data.first_name} ${response.data.last_name}` })
      setLoading('')

      // Get todo
      ttCv2Axios.get(`/todo/task?staff_id=${staff_id}`).then((result) => {
        setTodo([...(result.data?.overdue), ...(result?.data?.update)])
      })

    }).catch((error) => {
      dispatch(toast.push.error({ message: error?.message }))
      navigate('/admin/staff-list')
      setLoading('')
    })
    //eslint-disable-next-line
  }, [])

  return (
    <div className="staff-profile-page-div">
      <Modal modal={modal} setModal={setModal} />
      <div className="section-one-div">
        {!loading && !isProfileComplete && (
          <div
            className="verification-warning-banner"
            role="button"
            tabIndex={0}
            onClick={() => navigate(`/admin/staff-list/${staff_id}/verification`)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate(`/admin/staff-list/${staff_id}/verification`)}
          >
            <div className="banner-left">
              <TbAlertTriangle className="banner-icon" />
              <div>
                <strong>Profile verification incomplete — {profileCompletion}% completed</strong>
                <p>Click to view missing details. App access can only be enabled at 100%.</p>
              </div>
            </div>
            <span className="banner-cta">View checklist</span>
          </div>
        )}
        {/* Personal info */}
        <div className="list-details-div" id="title1">
          <h3>Personal Info</h3>
          {loading
            ? <SpinWithMessage load={loading === 'fetch'} fullView />
            : <>
              <div className="staff-avatar-header">
                <input
                  ref={profileFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleProfileFileSelected}
                  style={{ display: 'none' }}
                />
                {(() => {
                  const radius = 50
                  const circumference = 2 * Math.PI * radius
                  const strokeDashoffset = circumference - (profileCompletion / 100) * circumference
                  const ringColor = isProfileComplete ? '#16a34a' : (profileCompletion >= 70 ? '#2563eb' : '#f59e0b')
                  return (
                    <div
                      className={`avatar-wrapper avatar-ring-wrapper ${isProfileComplete ? 'verified' : 'incomplete'}`}
                      onClick={openFullImagePreview}
                      title="Click to view or update profile photo"
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openFullImagePreview()}
                    >
                      <svg className="avatar-progress-ring" viewBox="0 0 112 112" aria-hidden="true">
                        <circle
                          className="ring-track"
                          cx="56"
                          cy="56"
                          r={radius}
                          fill="none"
                          strokeWidth="5"
                        />
                        <circle
                          className="ring-progress"
                          cx="56"
                          cy="56"
                          r={radius}
                          fill="none"
                          stroke={ringColor}
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                          transform="rotate(-90 56 56)"
                        />
                      </svg>
                      <img
                        src={staffProfileImage}
                        alt={staffFullName || 'Staff profile'}
                        onError={(e) => {
                          e.currentTarget.src = getDummyProfileImagePath(data?.last_name || staffFullName)
                        }}
                      />
                      {isProfileComplete ? (
                        <span className="avatar-verified-badge" title="Profile verified (100%)">
                          <TbRosetteDiscountCheckFilled />
                        </span>
                      ) : (
                        <span
                          className="avatar-percent-badge"
                          title={`Profile ${profileCompletion}% complete`}
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`/admin/staff-list/${staff_id}/verification`)
                          }}
                        >
                          {profileCompletion}%
                        </span>
                      )}
                    </div>
                  )
                })()}
                <div className="avatar-meta">
                  <h4>{staffFullName}</h4>
                  <p>{data?.designation || 'Staff'}</p>
                  <button
                    type="button"
                    className={`avatar-status-link ${isProfileComplete ? 'complete' : 'pending'}`}
                    onClick={() => navigate(`/admin/staff-list/${staff_id}/verification`)}
                  >
                    {isProfileComplete ? '100% Verified profile' : `${profileCompletion}% Complete — View missing items`}
                  </button>
                </div>
              </div>
              <div className="list-item-div">
                <span><p>Full name</p></span>
                <span><p>: {data?.first_name} {data?.last_name}</p>
                  {data?.pro_account?.[0] && <span className='pro-icon' title='Pro account badge'><RiShieldStarLine /></span>}
                </span>
              </div>
              <div className="list-item-div">
                <span><p>Date of Birth</p></span>
                <span><p>: {new Date(data?.dob).toDateString()} {data?.dob && `(${findAgeFromDate(data?.dob)} age)`}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Address</p></span>
                <span><p>: {data?.address?.address}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Place</p></span>
                <span><p>: {data?.address?.place}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Post office</p></span>
                <span><p>: {data?.address?.post} - {data?.address?.pin_code}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>District</p></span>
                <span><p>: {data?.address?.district}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>State</p></span>
                <span><p>: {data?.address?.state}, {data?.address?.country}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Email ID</p></span>
                <span><p>: {data?.email_address?.mail}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Blood Group</p></span>
                <span><p>: {data?.blood_group ? `${data?.blood_group}ve` : 'Nill'}</p></span>
              </div>
            </>}
        </div>
        {loading !== 'fetch' && (
          <>
            <StaffMobileNumbers data={data} actionFor={(field, label, contact) => canEditProfile &&
              <SingleButton type="button" name={contact?.number ? 'Change number' : 'Add number'} classNames="sm btn-tertiary"
                onClick={() => openContactEditor(field, label, contact)} />} />
            <StaffRelativeContact contacts={data.relative_contacts} contact={data.relative_contact}
              actionFor={(type, label, entry) => canEditProfile &&
                <SingleButton type="button" name={entry ? 'Update ' + label.toLowerCase() : 'Add ' + label.toLowerCase()}
                  classNames="sm btn-primary" onClick={() => openContactEditor('relative_contact', label, entry, type)} />} />
          </>
        )}
        {/* Professional */}
        <div className="list-details-div" id="title3">
          <div className="title">
            <h3>Professional Info</h3>
          </div>
          {loading
            ? <SpinWithMessage load={loading === 'fetch'} fullView />
            : <>
              <div className="list-item-div">
                <span><p>Current Status</p></span>
                <span>: {data?.delete
                  ? <Badge text={'Resign'} className={'error-fill'} icon={<FaCheckCircle />} />
                  : <Badge text={'Active'} className={'success-fill'} icon={<FaCheckCircle />} />}
                </span>
              </div>
              <div className="list-item-div">
                <span><p>Alliance account</p></span>
                <span>
                  <Badge text={({
                    ACTIVE: 'Active', PENDING: 'Pending activation', DISABLED: 'Disabled'
                  }[data?.auth_status] || 'Unavailable')}
                    className={data?.auth_status === 'DISABLED' ? 'error-fill' : 'success-not-fill'} />
                </span>
              </div>
              <div className="list-item-div">
                <span><p>App access</p></span>
                <span>
                  <Badge
                    text={appAccessEnabled
                      ? 'Enabled'
                      : (data?.app_access_reason ? `Disabled (${data.app_access_reason})` : 'Disabled')}
                    className={appAccessEnabled ? 'success-not-fill' : 'error-fill'}
                  />
                  {canChangeAccess && (
                    <SingleButton
                      type="button"
                      name={appAccessEnabled ? 'Disable app access' : 'Enable app access'}
                      classNames={appAccessEnabled ? 'sm btn-danger' : 'sm btn-primary'}
                      onClick={toggleAppAccess}
                      disabled={updatingAppAccess || !canEnableAppAccess}
                      title={!canEnableAppAccess ? `Complete 100% profile verification (${profileCompletion}%) first` : undefined}
                    />
                  )}
                </span>
              </div>
              {data?.delete && <>
                <div className="list-item-div">
                  <span><p>Resign date</p></span>
                  <span><p>: {new Date(data?.resign_date)?.toDateString()}</p></span>
                </div>
                <div className="list-item-div">
                  <span><p>Left reason</p></span>
                  <span><p>: {data?.deleteReason?.reason}</p></span>
                </div>
              </>}
              <div className="list-item-div">
                <span><p>SID</p></span>
                <span><p>: {data?.sid}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Join Date</p></span>
                <span><p>: {data?.join_date ? new Date(data?.join_date)?.toDateString() : 'Nill'}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Designation</p></span>
                <span><p>: {data?.designation}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Work mode</p></span>
                <span><p>: {data?.work_mode}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Employee type</p></span>
                <span><p>: {data?.e_type}</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Salary</p></span>
                <span><p>: ₹{data?.current_salary} / Month</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Working days</p></span>
                <span><p>: {data?.current_working_days} Days / Month</p></span>
              </div>
              <div className="list-item-div">
                <span><p>Working time</p></span>
                <span><p>: {getTimeFromSecond(data?.current_working_time) || '0m'} / Day</p></span>
              </div>
              <div className="list-item-div">
                <span><p>C/F</p></span>
                <span><p>: {getTimeFromSecond(data?.balance_CF) || '0m'}</p></span>
              </div>
            </>}
        </div>

        {/* Todo */}
        {loading !== 'fetch' && !data?.delete && user?.allowed_origins?.includes('ttcr_stfAcc_write') &&
          <div className="reg-work-div" id="title3">
            <div className="title">
              <h3>To Do List</h3>
              <SingleButton classNames={'sm btn-tertiary'} style={{ fontSize: '11px' }}
                name={'New'} stIcon={<HiPlus />}
                onClick={() => openWorkModal()} />
            </div>
            <div className="content-div">
              {!todo?.[0] ? <SpinWithMessage message='No To Dos' height={'200px'} icon={<FaListCheck />} spin={false} />
                // eslint-disable-next-line
                : todo?.map((work) => <TodoItem key={work._id} data={work} setAllTodo={setTodo}
                  admin={true} newTaskFn={openWorkModal} />)
              }
            </div>

          </div>}

      </div>
      <div className="section-two-div">
        <div className="section-border">
          <div className="sub-menu-div">
            <h4>Sub menus</h4>
            <ul>
              <li onClick={() => scrollTo('title1')}>Personal Info</li>
              <li onClick={() => scrollTo('contact_info')}>Mobile Numbers</li>
              <li onClick={() => scrollTo('relative_contact')}>Emergency Contact</li>
              <li onClick={() => scrollTo('title3')}>Professional Info</li>
              {loading !== 'fetch' && !data?.delete && user?.allowed_origins?.includes('ttcr_stfAcc_write') &&
                <li onClick={() => scrollTo('title3')}>To Do List</li>}
            </ul>
          </div>
          {loading !== 'fetch' && user?.allowed_origins?.includes('ttcr_stfAcc_write') &&
            <>
              <div className="sub-section-two small">
                <SingleButton stIcon={<GrEdit />} classNames={'btn-tertiary icon-only'} style={{ width: '100%' }} onClick={() => setModal({
                  status: true,
                  title: 'Update details',
                  content: <EditStaff data={data} setData={setData} setModal={setModal} />,
                  width: '600px'
                })} />
                {!data?.delete && <SingleButton stIcon={<FiSettings />} classNames={'btn-tertiary icon-only'} style={{ width: '100%' }}
                  onClick={() => navigate(`/admin/staff-list/${staff_id}/settings`)} />}
                {canChangeAccess && <SingleButton
                  title={!canEnableAppAccess ? `Complete 100% profile verification (${profileCompletion}%) first` : (appAccessEnabled ? 'Disable app access' : 'Enable app access')}
                  stIcon={appAccessEnabled ? <TbDeviceMobileOff /> : <TbDeviceMobileCheck />}
                  classNames={appAccessEnabled ? 'btn-danger icon-only' : 'btn-primary icon-only'}
                  style={{ width: '100%' }}
                  onClick={toggleAppAccess}
                  disabled={updatingAppAccess || !canEnableAppAccess}
                />}
                {!data?.delete && <SingleButton stIcon={<GoTrash />} classNames={'btn-danger icon-only'} style={{ width: '100%' }}
                  onClick={() => setModal({
                    status: true, title: 'Delete Profile', content: <DeleteStaff deleteId={data?._id} setData={setData} setModal={setModal} />
                  })} />}
              </div>

              <div className="sub-section-two big">
                <SingleButton name={'Update profile'} classNames={'btn-tertiary'} style={{ width: '100%' }} onClick={() => setModal({
                  status: true,
                  title: 'Update details',
                  content: <EditStaff data={data} setData={setData} setModal={setModal} />,
                  width: '600px'
                })} />
                <SingleButton name={'Settings'} classNames={'btn-tertiary'} style={{ width: '100%' }}
                  onClick={() => navigate(`/admin/staff-list/${staff_id}/settings`)} />
                {canChangeAccess && <SingleButton
                  name={appAccessEnabled ? 'Disable app access' : 'Enable app access'}
                  classNames={appAccessEnabled ? 'btn-danger' : 'btn-primary'}
                  style={{ width: '100%' }}
                  onClick={toggleAppAccess}
                  disabled={updatingAppAccess || !canEnableAppAccess}
                  title={!canEnableAppAccess ? `Complete 100% profile verification (${profileCompletion}%) first` : undefined}
                />}
                {!data?.delete && <SingleButton name={'Leave staff'} classNames={'btn-danger'} style={{ width: '100%' }}
                  onClick={() => setModal({
                    status: true, title: 'Delete Profile', content: <DeleteStaff deleteId={data?._id} setData={setData} setModal={setModal} />
                  })} />}
              </div>
            </>
          }
        </div>
      </div>
    </div >
  )
}

export default StaffProfile
