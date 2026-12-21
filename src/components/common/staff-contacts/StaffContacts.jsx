import React from 'react'
import Badge from '../badge/Badge'
import './staff-contacts.scss'

export const staffMobileFields = [
    ['primary_number', 'Primary number'],
    ['secondary_number', 'Secondary number'],
    ['official_number', 'Official number']
]

export function formatStaffPhone(contact) {
    return contact?.number
        ? '+' + String(contact.country_code || '91').replace(/^\++/, '') + ' ' + contact.number
        : 'Not set'
}

export function StaffMobileNumbers({ data, actionFor }) {
    return (
        <section className="staff-contact-section" id="contact_info">
            <h3>Mobile numbers</h3>
            <div className="staff-phone-grid">
                {staffMobileFields.map(([field, label]) => {
                    const contact = data?.[field]
                    return (
                        <div key={field} className="staff-contact-item">
                            <h4>{label}</h4>
                            <p>{formatStaffPhone(contact)}</p>
                            {contact?.number && <div className="staff-phone-status">
                                <Badge text={contact.verified ? 'SMS verified' : 'SMS unverified'}
                                    className={contact.verified ? 'success-not-fill' : 'warning-not-fill'} />
                                <Badge text={contact.wa_verified ? 'WhatsApp verified' : 'WhatsApp unverified'}
                                    className={contact.wa_verified ? 'success-not-fill' : 'warning-not-fill'} />
                            </div>}
                            {actionFor?.(field, label, contact)}
                        </div>
                    )
                })}
            </div>
        </section>
    )
}

export const relativeSlots = [
    ['primary', 'Primary relative'],
    ['secondary', 'Secondary contact']
]

export function getRelativeContactsMap(contacts, legacyContact) {
    const map = {}
    if (Array.isArray(contacts)) {
        contacts.forEach((item) => {
            if (item && (item.name || item.number)) {
                const key = item.type === 'secondary' ? 'secondary' : 'primary'
                if (!map[key]) {
                    map[key] = item
                } else if (!map.secondary) {
                    map.secondary = item
                }
            }
        })
    }
    if (!map.primary && legacyContact && (legacyContact.name || legacyContact.number)) {
        map.primary = { ...legacyContact, type: 'primary' }
    }
    return map
}

export function StaffRelativeContact({ contacts, contact, action, actionFor }) {
    const relativeMap = getRelativeContactsMap(contacts, contact)
    return (
        <section className="staff-contact-section" id="relative_contact">
            <div className="staff-contact-heading">
                <h3>Relative contacts</h3>
                {action}
            </div>
            <div className="staff-phone-grid">
                {relativeSlots.map(([type, label]) => {
                    const entry = relativeMap[type]
                    return (
                        <div key={type} className="staff-contact-item">
                            <h4>{label}</h4>
                            {entry ? (
                                <dl className="staff-relative-item-details">
                                    <div><dt>Full name</dt><dd>{entry.name || 'Not set'}</dd></div>
                                    <div><dt>Relationship</dt><dd>{entry.relationship || 'Not set'}</dd></div>
                                    <div><dt>Mobile number</dt><dd>{formatStaffPhone(entry)}</dd></div>
                                </dl>
                            ) : (
                                <p className="staff-contact-empty">Not added</p>
                            )}
                            {actionFor?.(type, label, entry)}
                        </div>
                    )
                })}
            </div>
        </section>
    )
}
