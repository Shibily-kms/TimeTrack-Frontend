import React, { useEffect, useState } from 'react'
import './software-origins.scss'
import { origins_head_list } from '../../../assets/javascript/const-data'
import NullApp from '../../../assets/images/app-icons/Null.jpg'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { setAdminActivePage } from '../../../redux/features/user/systemSlice'
import { ttCv2Axios } from '../../../config/axios'


const SoftwareOrigins = ({ setPageHead }) => {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const [staffList, setStaffList] = useState([])

    useEffect(() => {
        setPageHead({ title: 'App Origin Access' })
        dispatch(setAdminActivePage('software-origins'))

        ttCv2Axios.get('/worker/software-origins/all/staff-summary')
            .then((response) => {
                setStaffList(Array.isArray(response?.data) ? response.data : [])
            })
            .catch(() => {
                setStaffList([])
            })
        // eslint-disable-next-line
    }, [])

    const getAssignedStaffCount = (originId) => {
        if (!originId) return 0
        return staffList.filter((staff) =>
            Array.isArray(staff?.allowed_origins) &&
            staff.allowed_origins.some((key) => String(key || '').startsWith(originId))
        ).length
    }

    return (
        <div className="software-origins-page-div">
            <div className="section-content">
                <div className="box-header">
                    {origins_head_list?.map((oh) => {
                        const count = getAssignedStaffCount(oh?.id)
                        return (
                            <div className="box" key={oh?.id} onClick={() => navigate(`/admin/software-origins/${oh?.id}`)}>
                                <div className="icon-div">
                                    <img alt='icon' src={oh.icon || NullApp} />
                                </div>
                                <div className="content">
                                    <h3>{oh?.title}</h3>
                                    <p>{oh?.description || 'Click to view'}</p>
                                </div>
                                {count > 0 && (
                                    <div className="label-div">
                                        <p>{count} Staff</p>
                                    </div>
                                )}
                            </div>
                        )
                    })}

                    <div className="box" onClick={() => navigate(`/admin/software-origins/dvur`)}>
                        <div className="icon-div">
                            <img alt='icon' src={NullApp} />
                        </div>
                        <div className="content">
                            <h3>{'Developer App'}</h3>
                            <p>{'Access the developer mode'}</p>
                        </div>
                        {getAssignedStaffCount('dvur') > 0 && (
                            <div className="label-div">
                                <p>{getAssignedStaffCount('dvur')} Staff</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default SoftwareOrigins
