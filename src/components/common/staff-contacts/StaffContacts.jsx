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

export function StaffRelativeContact({ contact, action }) {
    return (
        <section className="staff-contact-section" id="relative_contact">
            <div className="staff-contact-heading">
                <h3>Relative contact</h3>
                {action}
            </div>
            {contact?.name ? (
                <dl className="staff-relative-details">
                    <div><dt>Name</dt><dd>{contact.name}</dd></div>
                    <div><dt>Mobile number</dt><dd>{formatStaffPhone(contact)}</dd></div>
                </dl>
            ) : <p>No relative contact added</p>}
        </section>
    )
}
