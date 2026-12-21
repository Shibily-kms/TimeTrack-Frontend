import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { ttCv2Axios } from '../../../config/axios'
import { toast } from '../../../redux/features/user/systemSlice'
import MobileInput from '../../common/inputs/MobileInput'
import NormalInput from '../../common/inputs/NormalInput'
import SingleButton from '../../common/buttons/SingleButton'
import {
    primary_relative_relationships,
    secondary_relative_relationships
} from '../../../assets/javascript/const-data'

export default function EditStaffContact({ staffId, field, label, contact, relativeType = 'primary', onSave }) {
    const dispatch = useDispatch()
    const [phone, setPhone] = useState(contact || {})
    const [name, setName] = useState(contact?.name || '')
    const relationshipOptions = relativeType === 'secondary'
        ? secondary_relative_relationships
        : primary_relative_relationships
    const existingRelationship = contact?.relationship || ''
    const isPresetRelationship = !existingRelationship || relationshipOptions.includes(existingRelationship)
    const [relationship, setRelationship] = useState(isPresetRelationship ? existingRelationship : 'Other')
    const [otherRelationship, setOtherRelationship] = useState(isPresetRelationship ? '' : existingRelationship)
    const [saving, setSaving] = useState(false)
    const relative = field === 'relative_contact'

    const submit = async (event) => {
        event.preventDefault()
        if (saving) return
        const cleanCc = phone?.country_code
            ? String(phone.country_code).replace(/^\++/, '')
            : '91'
        const cleanNumber = String(phone?.number || '').trim()
        const finalRelationship = relationship === 'Other' ? otherRelationship.trim() : relationship
        if (relative && (!name.trim() || !finalRelationship || !cleanNumber)) {
            dispatch(toast.push.error({ message: 'Enter full name, relationship, and mobile number' }))
            return
        }
        setSaving(true)
        try {
            const endpoint = relative ? 'relative-contact' : 'mobile-numbers'
            const payload = relative
                ? {
                    type: relativeType,
                    name: name.trim(),
                    relationship: finalRelationship,
                    country_code: cleanCc,
                    number: cleanNumber
                }
                : { [field]: cleanNumber ? { country_code: cleanCc, number: cleanNumber } : null }
            const { data, message } = await ttCv2Axios.put('/worker/account/' + staffId + '/' + endpoint, payload)
            onSave(data)
            dispatch(toast.push.success({ message }))
        } catch (error) {
            dispatch(toast.push.error({ message: error.message }))
        } finally {
            setSaving(false)
        }
    }

    return (
        <form onSubmit={submit} style={{ display: 'grid', gap: '15px' }}>
            {relative && (
                <>
                    <NormalInput name="relative_name" label="Full name" value={name}
                        maxLength={100} onChangeFun={(event) => setName(event.target.value)} />
                    <div className='input-model-div select-input'>
                        <div>
                            <select required value={relationship} name="relative_relationship"
                                id="relative_relationship" onChange={(event) => setRelationship(event.target.value)}>
                                <option value="">Select...</option>
                                {relationshipOptions.map((option) => (
                                    <option key={option} value={option}>{option}</option>
                                ))}
                            </select>
                            <label htmlFor="relative_relationship">Relationship<span>*</span></label>
                        </div>
                    </div>
                    {relationship === 'Other' && (
                        <NormalInput name="relative_relationship_other" label="Specify relationship"
                            value={otherRelationship} maxLength={50}
                            onChangeFun={(event) => setOtherRelationship(event.target.value)} />
                    )}
                </>
            )}
            <MobileInput name={field} label={relative ? 'Mobile number' : label} isRequired={relative} enableSearch
                value={phone.number ? String(phone.country_code || '91').replace(/^\++/, '') + phone.number : ''}
                onChangeFun={({ country_code, number }) => setPhone({ country_code, number })} />
            {relative && (
                <p className="smallTD1" style={{ margin: 0 }}>
                    This number is not used for verification. Any country code and number can be entered.
                </p>
            )}
            <SingleButton name={saving ? 'Saving…' : 'Save'} type="submit" classNames="lg btn-tertiary"
                disabled={saving} style={{ width: '100%' }} />
        </form>
    )
}
