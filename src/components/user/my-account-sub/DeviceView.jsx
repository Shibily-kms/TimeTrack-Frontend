import React from 'react'
import './device-view.scss'
import { TbDeviceLaptop, TbDeviceMobile, TbDevices, TbDeviceTablet } from 'react-icons/tb'
import Badge from '../../common/badge/Badge'
import { convertIsoToAmPm } from '../../../assets/javascript/date-helper'
import SingleButton from '../../common/buttons/SingleButton'

const DeviceView = ({ device, terminateFunction }) => {
    const isCurrent = Boolean(device?.is_current_session)

    return (
        <div className="device-view-sub-div">
            <div className="device-view-head-div">
                <div className="icon-div">
                    {device.device_type === 'Desktop' && <TbDeviceLaptop />}
                    {device.device_type === 'Tablet' && <TbDeviceTablet />}
                    {device.device_type === 'Mobile' && <TbDeviceMobile />}
                    {(device.device_type === 'Other' || !device.device_type) && <TbDevices />}
                </div>
                <div className="title-div">
                    <h4>{device?.device_name || `${device?.os?.name || 'Unknown'}, ${device?.browser?.name || 'Unknown'}`}</h4>
                    <p className='d1'>
                        Platform: {device?.platform || device?.device_type}
                        {device?.ip_address ? ` • IP: ${device.ip_address}` : ''}
                    </p>
                </div>
            </div>
            <div className="content-div">
                <p className='d1'>Signed in at {new Date(device?.created_at).toDateString()}, {convertIsoToAmPm(new Date(device?.created_at))}</p>
                {device?.terminated
                    ? <Badge text={'Revoked'} className={'lg error-fill'} />
                    : isCurrent
                        ? <Badge text={'Current Device'} className={'lg info-fill'} />
                        : <p className='d1'>Last active on {new Date(device?.last_active).toDateString()}, {convertIsoToAmPm(new Date(device?.last_active))}</p>}
            </div>
            <div className="action-div">
                {!device?.terminated && !isCurrent && (
                    <SingleButton
                        name={'Revoke this device session'}
                        style={{ marginTop: '15px', width: '100%' }}
                        classNames={'lg btn-tertiary'}
                        onClick={() => terminateFunction(device.session_id || device.dvc_id, device.device_type)}
                    />
                )}
            </div>
        </div>
    )
}

export default DeviceView
