import React, { useEffect, useMemo, useState } from 'react'
import './notifications.scss'
import { useDispatch } from 'react-redux'
import { ttCv2Axios } from '../../../config/axios'
import { setAdminActivePage, toast } from '../../../redux/features/user/systemSlice'
import SingleButton from '../../../components/common/buttons/SingleButton'
import { FiSend, FiRefreshCw } from 'react-icons/fi'

const CATEGORIES = [
    { value: 'other', label: 'Other notifications' },
    { value: 'attendance', label: 'Attendance notifications' },
    { value: 'todo', label: 'To-do notifications' },
    { value: 'security', label: 'Security notifications' },
]

const ROUTES = [
    { value: '', label: 'Default (App Home)' },
    { value: 'home', label: 'Home' },
    { value: 'leave', label: 'Leave applications' },
    { value: 'todo', label: 'My To-Do' },
    { value: 'reports', label: 'Reports' },
    { value: 'profile_contacts', label: 'Profile → Contacts' },
    { value: 'profile_email', label: 'Profile → Email' },
    { value: 'devices', label: 'Devices' },
    { value: 'notifications', label: 'Notification Settings' },
]

const Notifications = ({ setPageHead }) => {
    const dispatch = useDispatch()
    const [tab, setTab] = useState('send')
    const [staffOptions, setStaffOptions] = useState([])
    const [staffSearch, setStaffSearch] = useState('')
    const [sending, setSending] = useState(false)
    const [form, setForm] = useState({
        audience: 'all',
        staff_ids: [],
        category: 'other',
        title: '',
        body: '',
        route: '',
    })

    const [history, setHistory] = useState([])
    const [historyLoading, setHistoryLoading] = useState(false)
    const [pagination, setPagination] = useState({ page: 1, limit: 25, total: 0, total_pages: 1 })
    const [filters, setFilters] = useState({ category: '', origin: '', page: 1 })

    useEffect(() => {
        dispatch(setAdminActivePage('notifications'))
        setPageHead({
            title: 'Notifications',
            desc: 'Send announcements or targeted alerts and inspect delivery history.',
        })
        loadStaffOptions()
        // eslint-disable-next-line
    }, [])

    useEffect(() => {
        if (tab === 'history') {
            loadHistory(filters.page)
        }
        // eslint-disable-next-line
    }, [tab, filters.category, filters.origin, filters.page])

    const loadStaffOptions = () => {
        ttCv2Axios.get('/notifications/staff-options').then((res) => {
            setStaffOptions(Array.isArray(res?.data) ? res.data : [])
        }).catch((err) => {
            dispatch(toast.push.error({ message: err?.message || 'Failed to load staff list' }))
        })
    }

    const loadHistory = (page = 1) => {
        setHistoryLoading(true)
        const params = { page, limit: 25 }
        if (filters.category) params.category = filters.category
        if (filters.origin) params.origin = filters.origin
        ttCv2Axios.get('/notifications/history', { params }).then((res) => {
            setHistory(Array.isArray(res?.data?.items) ? res.data.items : [])
            setPagination(res?.data?.pagination || { page: 1, limit: 25, total: 0, total_pages: 1 })
        }).catch((err) => {
            dispatch(toast.push.error({ message: err?.message || 'Failed to load notification history' }))
        }).finally(() => setHistoryLoading(false))
    }

    const filteredStaff = useMemo(() => {
        const q = staffSearch.trim().toLowerCase()
        if (!q) return staffOptions
        return staffOptions.filter((s) =>
            `${s.name} ${s.sid} ${s.designation}`.toLowerCase().includes(q)
        )
    }, [staffOptions, staffSearch])

    const toggleStaff = (id) => {
        setForm((prev) => {
            const exists = prev.staff_ids.includes(id)
            return {
                ...prev,
                staff_ids: exists ? prev.staff_ids.filter((x) => x !== id) : [...prev.staff_ids, id],
            }
        })
    }

    const handleSend = (e) => {
        e.preventDefault()
        if (!form.title.trim()) {
            dispatch(toast.push.error({ message: 'Enter a notification title' }))
            return
        }
        if (form.audience === 'selected' && form.staff_ids.length === 0) {
            dispatch(toast.push.error({ message: 'Select at least one staff member' }))
            return
        }
        setSending(true)
        ttCv2Axios.post('/notifications/send', {
            audience: form.audience,
            staff_ids: form.audience === 'selected' ? form.staff_ids : [],
            category: form.category,
            title: form.title.trim(),
            body: form.body.trim(),
            route: form.route || null,
        }).then((res) => {
            const count = res?.data?.recipient_count || 0
            dispatch(toast.push.success({ message: `Notification queued for ${count} staff` }))
            setForm((prev) => ({ ...prev, title: '', body: '', route: '', staff_ids: [] }))
        }).catch((err) => {
            dispatch(toast.push.error({ message: err?.message || 'Failed to send notification' }))
        }).finally(() => setSending(false))
    }

    const formatCounts = (item) => {
        const devices = Array.isArray(item?.delivery?.devices) ? item.delivery.devices : []
        const sent = item?.delivery?.sent_count ?? 0
        const delivered = devices.filter((d) => ['delivered', 'dismissed', 'opened', 'read'].includes(d.status)).length
        const opened = devices.filter((d) => ['opened', 'read'].includes(d.status)).length
        return `${sent} sent · ${delivered} delivered · ${opened} opened`
    }

    return (
        <div className="admin-notifications-page">
            <div className="notif-tabs">
                <button
                    type="button"
                    className={tab === 'send' ? 'active' : ''}
                    onClick={() => setTab('send')}
                >
                    Send Notification
                </button>
                <button
                    type="button"
                    className={tab === 'history' ? 'active' : ''}
                    onClick={() => setTab('history')}
                >
                    History
                </button>
            </div>

            {tab === 'send' ? (
                <form className="notif-card" onSubmit={handleSend}>
                    <div className="notif-grid">
                        <div className="notif-field">
                            <label>Audience</label>
                            <div className="audience-toggle">
                                <button
                                    type="button"
                                    className={form.audience === 'all' ? 'active' : ''}
                                    onClick={() => setForm({ ...form, audience: 'all' })}
                                >
                                    All Active Staff ({staffOptions.length})
                                </button>
                                <button
                                    type="button"
                                    className={form.audience === 'selected' ? 'active' : ''}
                                    onClick={() => setForm({ ...form, audience: 'selected' })}
                                >
                                    Select Staff ({form.staff_ids.length})
                                </button>
                            </div>
                        </div>

                        <div className="notif-field">
                            <label>Category</label>
                            <select
                                value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                            >
                                {CATEGORIES.map((cat) => (
                                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="notif-field">
                            <label>Tap Destination (optional)</label>
                            <select
                                value={form.route}
                                onChange={(e) => setForm({ ...form, route: e.target.value })}
                            >
                                {ROUTES.map((r) => (
                                    <option key={r.value} value={r.value}>{r.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {form.audience === 'selected' && (
                        <div className="staff-picker">
                            <input
                                type="text"
                                placeholder="Search staff by name, ID, or designation..."
                                value={staffSearch}
                                onChange={(e) => setStaffSearch(e.target.value)}
                            />
                            <div className="staff-list">
                                {filteredStaff.map((staff) => (
                                    <label key={staff._id} className="staff-row">
                                        <input
                                            type="checkbox"
                                            checked={form.staff_ids.includes(staff._id)}
                                            onChange={() => toggleStaff(staff._id)}
                                        />
                                        <span className="staff-name">{staff.name}</span>
                                        <span className="staff-meta">{staff.sid} {staff.designation ? `· ${staff.designation}` : ''}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="notif-field">
                        <label>Title</label>
                        <input
                            type="text"
                            maxLength={140}
                            placeholder="e.g. Happy Anniversary Alliance Team!"
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.target.value })}
                        />
                    </div>

                    <div className="notif-field">
                        <label>Message Body</label>
                        <textarea
                            rows={4}
                            placeholder="Write your notification message..."
                            value={form.body}
                            onChange={(e) => setForm({ ...form, body: e.target.value })}
                        />
                    </div>

                    <div className="notif-actions">
                        <SingleButton
                            type="submit"
                            classNames="lg"
                            stIcon={<FiSend />}
                            name={sending ? 'Sending...' : 'Send Notification'}
                            disabled={sending}
                            onClick={handleSend}
                        />
                    </div>
                </form>
            ) : (
                <div className="notif-card">
                    <div className="history-toolbar">
                        <select
                            value={filters.category}
                            onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
                        >
                            <option value="">All Categories</option>
                            {CATEGORIES.map((cat) => (
                                <option key={cat.value} value={cat.value}>{cat.label}</option>
                            ))}
                        </select>
                        <select
                            value={filters.origin}
                            onChange={(e) => setFilters({ ...filters, origin: e.target.value, page: 1 })}
                        >
                            <option value="">All Origins</option>
                            <option value="server_fcm">Server FCM</option>
                            <option value="device_local">Device Local</option>
                        </select>
                        <button type="button" className="refresh-btn" onClick={() => loadHistory(filters.page)}>
                            <FiRefreshCw /> Refresh
                        </button>
                    </div>

                    {historyLoading ? (
                        <p className="empty-text">Loading history...</p>
                    ) : history.length === 0 ? (
                        <p className="empty-text">No notifications found.</p>
                    ) : (
                        <div className="history-table-wrap">
                            <table className="history-table">
                                <thead>
                                    <tr>
                                        <th>Time</th>
                                        <th>Title / Message</th>
                                        <th>Category</th>
                                        <th>Recipients</th>
                                        <th>Delivery</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {history.map((item) => (
                                        <tr key={item.notification_id}>
                                            <td>{item.triggered_at ? new Date(item.triggered_at).toLocaleString() : '-'}</td>
                                            <td>
                                                <strong>{item.title}</strong>
                                                {item.body && <div className="sub">{item.body}</div>}
                                            </td>
                                            <td>
                                                <span className="pill">{item.category || 'other'}</span>
                                                {item.sub_type && <div className="sub">{item.sub_type}</div>}
                                            </td>
                                            <td>
                                                {item.recipients?.length > 2
                                                    ? `${item.recipients.length} staff`
                                                    : (item.recipients || []).map((r) => r.name).join(', ') || '-'}
                                            </td>
                                            <td>{formatCounts(item)}</td>
                                            <td><span className={`pill status-${item.status}`}>{item.status}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {pagination.total_pages > 1 && (
                        <div className="history-pagination">
                            <button
                                type="button"
                                disabled={filters.page <= 1}
                                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                            >
                                Previous
                            </button>
                            <span>Page {pagination.page} of {pagination.total_pages}</span>
                            <button
                                type="button"
                                disabled={filters.page >= pagination.total_pages}
                                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}

export default Notifications
