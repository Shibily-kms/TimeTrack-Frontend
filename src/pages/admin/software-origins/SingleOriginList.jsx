import React, { useEffect, useMemo, useState } from 'react'
import './software-origins.scss'
import { useNavigate, useParams } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { ttCv2Axios } from '../../../config/axios'
import { origins_head_list } from '../../../assets/javascript/const-data'
import { setAdminActivePage } from '../../../redux/features/user/systemSlice'
import SpinWithMessage from '../../../components/common/spinners/SpinWithMessage'
import { BiMessageSquareError } from 'react-icons/bi'
import { IoChevronForward } from 'react-icons/io5'

const SingleOriginList = ({ setPageHead }) => {
    const params = useParams()
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const [error, setError] = useState('')
    const [loading, setLoading] = useState('')
    const [allStaff, setAllStaff] = useState([])

    const originHead = useMemo(
        () => origins_head_list.find((a) => a.id === params.origin_id) || null,
        [params.origin_id]
    )

    const isDeveloperOrigin = params.origin_id === 'dvur'

    useEffect(() => {
        dispatch(setAdminActivePage('software-origins'))

        if (!originHead && !isDeveloperOrigin) {
            setPageHead({ title: `App Origin Access / ${params?.origin_id}` })
            setError('Invalid Origin Id')
            return
        }

        const title = isDeveloperOrigin ? 'Developer App' : originHead?.title
        setPageHead({ title: `App Origin Access / ${title}` })
        setError('')
        setLoading('fetch')

        ttCv2Axios.get('/worker/software-origins/all/staff-summary')
            .then((response) => {
                setAllStaff(Array.isArray(response?.data) ? response.data : [])
                setLoading('')
            })
            .catch((err) => {
                setError(err?.message || 'Failed to load staff list')
                setLoading('')
            })
        // eslint-disable-next-line
    }, [params.origin_id])

    const sections = useMemo(() => {
        if (isDeveloperOrigin) {
            return [{
                id: 'dvur_backup',
                title: 'Developer Mode Access',
                description: 'Manage staff with developer mode access (requires developer access to edit)',
                origins: [{ key: 'dvur_backup_read', name: 'Developer Access' }]
            }]
        }
        return originHead?.sections || []
    }, [isDeveloperOrigin, originHead])

    const getSectionStaffCount = (section) => {
        const keys = (section?.origins || []).map((option) => option.key)
        return allStaff.filter((staff) =>
            Array.isArray(staff?.allowed_origins) &&
            staff.allowed_origins.some((key) => keys.includes(key))
        ).length
    }

    return (
        <div className="origin-sections-page-div">
            {(loading === 'fetch' || error) && (
                <SpinWithMessage
                    load={loading === 'fetch'}
                    height={'400px'}
                    message={error}
                    icon={<BiMessageSquareError />}
                />
            )}

            {loading !== 'fetch' && !error && (
                <div className="origin-section-list">
                    {sections.map((section) => {
                        const staffCount = getSectionStaffCount(section)
                        return (
                            <div
                                className="origin-section-card"
                                key={section.id}
                                onClick={() => navigate(`/admin/software-origins/${params.origin_id}/${section.id}`)}
                            >
                                <div className="card-info">
                                    <h3>{section.title}</h3>
                                    <p>{section.description || 'Click to manage staff access'}</p>
                                    <div className="access-types-row">
                                        {(section.origins || []).map((option) => (
                                            <span className="access-type-tag" key={option.key}>
                                                {option.name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="card-right">
                                    <span className="staff-count-badge">
                                        {staffCount} {staffCount === 1 ? 'Staff' : 'Staffs'}
                                    </span>
                                    <IoChevronForward className="card-arrow" />
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

export default SingleOriginList
