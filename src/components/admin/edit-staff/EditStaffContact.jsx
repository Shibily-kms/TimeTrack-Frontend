import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { ttCv2Axios } from '../../../config/axios'
import { toast } from '../../../redux/features/user/systemSlice'
import MobileInput from '../../common/inputs/MobileInput'
import NormalInput from '../../common/inputs/NormalInput'
import SingleButton from '../../common/buttons/SingleButton'

export default function EditStaffContact({ staffId, field, label, contact, onSave }) {
    const dispatch = useDispatch()
    const [phone, setPhone] = useState(contact || {})
    const [name, setName] = useState(contact?.name || '')
    const [saving, setSaving] = useState(false)
    const relative = field === 'relative_contact'

    const submit = async (event) => {
        event.preventDefault()
        if (saving) return
        if (relative && (!name.trim() || !phone.number)) {
            dispatch(toast.push.error({ message: 'Enter the relative’s name and mobile number' }))
            return
        }
        setSaving(true)
        try {
            const endpoint = relative ? 'relative-contact' : 'mobile-numbers'
            const { data, message } = await ttCv2Axios.put('/worker/account/' + staffId + '/' + endpoint,
                relative ? { ...phone, name } : { [field]: phone.number ? phone : null })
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
            {relative && <NormalInput name="relative_name" label="Relative’s name" value={name}
                maxLength={100} onChangeFun={(event) => setName(event.target.value)} />}
            <MobileInput name={field} label={label} isRequired={relative} enableSearch
                value={phone.number ? (phone.country_code || '91') + phone.number : ''}
                onChangeFun={({ country_code, number }) => setPhone({ country_code, number })} />
            <SingleButton name={saving ? 'Saving…' : 'Save'} type="submit" classNames="lg btn-tertiary"
                disabled={saving} style={{ width: '100%' }} />
        </form>
    )
}
