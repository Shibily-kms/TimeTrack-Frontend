import React, { useEffect, useMemo, useState } from 'react'
import './software-origins.scss'
import { useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { ttCv2Axios } from '../../../config/axios'
import { origins_head_list } from '../../../assets/javascript/const-data'
import { setAdminActivePage, toast } from '../../../redux/features/user/systemSlice'
import SpinWithMessage from '../../../components/common/spinners/SpinWithMessage'
import { BiMessageSquareError } from 'react-icons/bi'
import TableFilter from '../../../components/common/table-filter/TableFilter'

const OriginSectionStaff = ({ setPageHead }) => {
    const params = useParams()
    const dispatch = useDispatch()
    const { user } = useSelector((state) => state.userAuth)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState('')
    const [savingKey, setSavingKey] = useState('')
    const [allStaff, setAllStaff] = useState([])
    const [filterMode, setFilterMode] = useState('assigned') // 'assigned' | 'all'

    const isDeveloperOrigin = params.origin_id === 'dvur'
    const callerHasDvur = useMemo(
        () => Boolean(user?.allowed_origins?.some((key) => String(key || '').startsWith('dvur'))),
        [user?.allowed_origins]
    )

    const originHead = useMemo(
        () => origins_head_list.find((a) => a.id === params.origin_id) || null,
        [params.origin_id]
    )

    const section = useMemo(() => {
        if (isDeveloperOrigin && params.section_id === 'dvur_backup') {
            return {
                id: 'dvur_backup',
                title: 'Developer Mode Access',
                description: 'Manage staff with developer mode access (requires developer access to edit)',
                origins: [{ key: 'dvur_backup_read', name: 'Developer Access' }]
            }
        }
        return originHead?.sections?.find((item) => item.id === params.section_id) || null
    }, [isDeveloperOrigin, originHead, params.section_id])

    const sectionKeys = useMemo(
        () => (section?.origins || []).map((option) => option.key),
        [section]
    )

    const getStaffSectionKey = (staff) => {
        const list = Array.isArray(staff?.allowed_origins) ? staff.allowed_origins : []
        return sectionKeys.find((key) => list.includes(key)) || ''
    }

    useEffect(() => {
        dispatch(setAdminActivePage('software-origins'))

        if (!section) {
            setPageHead({ title: 'App Origin Access' })
            setError('Invalid Access Section')
            return
        }

        const appTitle = isDeveloperOrigin ? 'Developer App' : originHead?.title
        setPageHead({ title: `${appTitle} / ${section.title}` })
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
    }, [params.origin_id, params.section_id])

    const handleChangeAccess = async (staff, nextKey) => {
        if (isDeveloperOrigin && !callerHasDvur) return

        const staffId = String(staff?.staff_id)
        setSavingKey(staffId)

        try {
            const response = await ttCv2Axios.put(
                `/worker/software-origins/${params.origin_id}/staff/${staffId}`,
                {
                    remove_origins: sectionKeys,
                    add_origins: nextKey ? [nextKey] : [],
                }
            )
            const updatedOrigins = response?.data?.allowed_origins || []
            setAllStaff((prev) =>
                prev.map((item) =>
                    String(item.staff_id) === staffId
                        ? { ...item, allowed_origins: updatedOrigins }
                        : item
                )
            )
            dispatch(toast.push.success({
                message: nextKey
                    ? `Access updated for ${staff.full_name}`
                    : `Access removed for ${staff.full_name}`
            }))
        } catch (err) {
            dispatch(toast.push.error({ message: err?.message || 'Failed to update access' }))
        } finally {
            setSavingKey('')
        }
    }

    const assignedCount = useMemo(
        () => allStaff.filter((staff) => Boolean(getStaffSectionKey(staff))).length,
        // eslint-disable-next-line
        [allStaff, sectionKeys]
    )

    const displayedStaff = useMemo(() => {
        if (filterMode === 'assigned') {
            return allStaff.filter((staff) => Boolean(getStaffSectionKey(staff)))
        }
        return allStaff
        // eslint-disable-next-line
    }, [allStaff, filterMode, sectionKeys])

    return (
        <div className="single-origin-list-page-div">
            {(loading === 'fetch' || error) && (
                <SpinWithMessage
                    load={loading === 'fetch'}
                    height={'400px'}
                    message={error}
                    icon={<BiMessageSquareError />}
                />
            )}

            {loading !== 'fetch' && !error && (
                <>
                    <div className="origin-toolbar">
                        <div className="origin-tabs">
                            <button
                                type="button"
                                className={filterMode === 'assigned' ? 'tab-btn active' : 'tab-btn'}
                                onClick={() => setFilterMode('assigned')}
                            >
                                Assigned ({assignedCount})
                            </button>
                            <button
                                type="button"
                                className={filterMode === 'all' ? 'tab-btn active' : 'tab-btn'}
                                onClick={() => setFilterMode('all')}
                            >
                                All Staff ({allStaff.length})
                            </button>
                        </div>
                    </div>

                    <TableFilter>
                        <table>
                            <thead>
                                <tr>
                                    <th>Staff Name</th>
                                    <th>Staff ID</th>
                                    <th>Designation</th>
                                    <th>Access</th>
                                </tr>
                            </thead>
                            <tbody>
                                {displayedStaff.length === 0 ? [
                                    <tr key="empty-row">
                                        <td colSpan={4} style={{ textAlign: 'center', padding: '24px' }}>
                                            {filterMode === 'assigned'
                                                ? 'No staff currently assigned. Switch to "All Staff" to grant access.'
                                                : 'No staff found.'}
                                        </td>
                                    </tr>
                                ] : (
                                    displayedStaff.map((staff) => {
                                        const currentKey = getStaffSectionKey(staff)
                                        const isLockedDev = !callerHasDvur &&
                                            staff?.allowed_origins?.includes('dvur_backup_read') &&
                                            String(staff?.staff_id) !== String(user?.acc_id)
                                        const isSaving = savingKey === String(staff?.staff_id)

                                        return (
                                            <tr key={staff?.staff_id}>
                                                <td>{staff?.full_name}</td>
                                                <td>{staff?.sid || '-'}</td>
                                                <td>{staff?.designation || '-'}</td>
                                                <td>
                                                    {isDeveloperOrigin && !callerHasDvur ? (
                                                        <span>{currentKey ? 'Developer Access' : 'No access'}</span>
                                                    ) : (
                                                        <select
                                                            className="origin-access-select"
                                                            value={currentKey}
                                                            disabled={isLockedDev || isSaving}
                                                            onChange={(e) => handleChangeAccess(staff, e.target.value)}
                                                        >
                                                            <option value="">No access</option>
                                                            {(section?.origins || []).map((option) => (
                                                                <option key={option.key} value={option.key}>
                                                                    {option.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                    })
                                )}
                            </tbody>
                        </table>
                    </TableFilter>
                </>
            )}
        </div>
    )
}

export default OriginSectionStaff
