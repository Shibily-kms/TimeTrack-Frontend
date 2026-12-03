import React, { useEffect, useState } from 'react'
import './style.scss'
import { centralAuthAxios } from '../../../config/axios'
import { useDispatch } from 'react-redux'
import { toast } from '../../../redux/features/user/systemSlice'
import SpinWithMessage from '../../common/spinners/SpinWithMessage'
import Badge from '../../common/badge/Badge'
import { MdArrowForward } from "react-icons/md"
import Modal from '../../common/modal/Modal'
import { useNavigate } from 'react-router-dom'
import { TbDeviceLaptop, TbDeviceMobile, TbDeviceTablet, TbDevices } from "react-icons/tb"
import DeviceView from '../my-account-sub/DeviceView'
import SingleButton from '../../common/buttons/SingleButton'
import { clearMemorySession, startPkceSsoRedirect } from '../../../assets/javascript/auth-helper'
import { doLogOut } from '../../../redux/features/user/authSlice'

function groupCentralSessions(sessions = []) {
    const groups = new Map()

    sessions.forEach((s) => {
        const isMobile =
            s.platform === 'ANDROID' ||
            ['Android', 'iOS'].includes(s.app_info?.os_name || '')
        const deviceType = isMobile ? 'Mobile' : 'Desktop'

        if (!groups.has(deviceType)) {
            groups.set(deviceType, [])
        }

        groups.get(deviceType).push({
            session_id: s.session_id,
            dvc_id: s.session_id,
            device_type: deviceType,
            platform: s.platform,
            device_name: s.device_name || s.platform,
            is_current_session: Boolean(s.is_current_session),
            ip_address: s.ip_address,
            auth_method: s.auth_method,
            os: { name: s.app_info?.os_name || s.platform, version: '' },
            browser: { name: s.app_info?.browser_name || s.app_info?.app_id || 'App' },
            created_at: s.created_at,
            last_active: s.last_used_at,
            terminated: s.status !== 'ACTIVE' ? new Date() : null
        })
    })

    return Array.from(groups.entries()).map(([device_type, list]) => ({
        device_type,
        devices: list,
        count: list.length
    }))
}

const Devices = () => {
    const [loading, setLoading] = useState('')
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const [modal, setModal] = useState({ status: false })
    const [devices, setDevices] = useState([])

    const fetchDevices = () => {
        setLoading('fetch')
        centralAuthAxios.get('/sessions').then((response) => {
            const rawSessions = response?.data?.sessions || []
            setDevices(groupCentralSessions(rawSessions))
            setLoading('')
        }).catch((error) => {
            dispatch(toast.push.error({ message: error.message }))
            navigate('/?page=home')
            setLoading('')
        })
    }

    useEffect(() => {
        fetchDevices()
        // eslint-disable-next-line
    }, [])

    const doTerminateDevice = (sessionId) => {
        const ask = window.confirm('Are you sure you want to revoke this device session?')
        if (ask) {
            centralAuthAxios.delete(`/sessions/${sessionId}`).then(() => {
                setModal({ status: false })
                fetchDevices()
                dispatch(toast.push.success({ message: 'Device session revoked' }))
            }).catch((error) => {
                dispatch(toast.push.error({ message: error.message }))
                setModal({ status: false })
            })
        }
    }

    const handleSignOutAll = () => {
        const ask = window.confirm('Sign out from ALL active Web and Android devices?')
        if (ask) {
            setLoading('terminate')
            centralAuthAxios.post('/logout-all', {}).then(() => {
                clearMemorySession()
                dispatch(doLogOut())
                startPkceSsoRedirect({ returnTo: '/?page=home' })
            }).catch((error) => {
                dispatch(toast.push.error({ message: error?.message }))
                setLoading('')
            })
        }
    }

    const openModal = (title, content) => {
        setModal({ status: true, title, content })
    }

    const totalSessions = devices.reduce((sum, g) => sum + (g.devices?.length || 0), 0)

    return (
        <>
            <Modal modal={modal} setModal={setModal} />
            {loading === 'fetch'
                ? <SpinWithMessage load fullView />
                : <div className="sub-account-div device-comp-div">
                    <p className='smallTD2' style={{ marginBottom: "20px" }}>
                        Active Web browsers and Android mobile sessions signed in with your Alliance Central Identity.
                    </p>
                    {devices?.map((single, idx) => {
                        return <div className="listCard3-div" key={idx}>
                            <div className="listCard3-left-div">
                                <div className="icon-div">
                                    {single.device_type === 'Desktop' && <TbDeviceLaptop />}
                                    {single.device_type === 'Tablet' && <TbDeviceTablet />}
                                    {single.device_type === 'Mobile' && <TbDeviceMobile />}
                                    {(single.device_type === "Other Devices" || !single.device_type) && <TbDevices />}
                                </div>
                            </div>

                            <div className="listCard3-right-div">
                                <div className="list-head-div">
                                    <h3>{single?.devices?.length} Session(s) on {single.device_type}</h3>
                                </div>
                                {single?.devices?.map((device, index) => {
                                    return <div key={index} className="list-item-div"
                                        onClick={() => openModal('', <DeviceView device={device} terminateFunction={doTerminateDevice} />)}>
                                        <div className="list-item">
                                            <div className="item-content">
                                                <h4>{device?.device_name || `${device?.os?.name || 'Unknown'}, ${device?.browser?.name || 'Unknown'}`}</h4>
                                                <p className='d1'>
                                                    Platform: {device?.platform || single.device_type}
                                                    {device?.ip_address ? ` • IP: ${device.ip_address}` : ''}
                                                </p>
                                                {device?.terminated
                                                    ? <Badge text={'Revoked'} className={'error-fill'} />
                                                    : device?.is_current_session
                                                        ? <Badge text={'Current Device'} className={'info-fill'} />
                                                        : <p className='d1'>Last active on {new Date(device?.last_active).toDateString()}</p>}
                                            </div>
                                            <div className="item-right-div">
                                                <MdArrowForward />
                                            </div>
                                        </div>
                                    </div>
                                })}
                            </div>
                        </div>
                    })}

                    {totalSessions > 1 && (
                        <div className="listCard2-div">
                            <div className="listCard2-head-div">
                                <div className="title-section">
                                    <h3>Sign Out All Devices</h3>
                                    <p className='desc'>Immediately revoke every active Web and Android session</p>
                                </div>
                            </div>
                            <div className="clear-alert-div">
                                <SingleButton
                                    name={'Sign out from all devices'}
                                    style={{ width: '100%' }}
                                    loading={loading === 'terminate'}
                                    classNames={'btn-danger'}
                                    onClick={handleSignOutAll}
                                />
                            </div>
                        </div>
                    )}
                </div>}
        </>
    )
}

export default Devices
