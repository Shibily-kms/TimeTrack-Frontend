import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { ttCv2Axios } from '../../../config/axios'
import { toast } from '../../../redux/features/user/systemSlice'
import MobileInput from '../../common/inputs/MobileInput'
import NormalInput from '../../common/inputs/NormalInput'
import SingleButton from '../../common/buttons/SingleButton'

const normalizeCc = (cc) =>
    String(cc || '91')
        .trim()
        .replace(/^\++/, '')
        .replace(/\D/g, '') || '91'

function UpdatePrimaryMobile({ staffId, currentPrimary, setData, setModal }) {
    const dispatch = useDispatch()
    const [loading, setLoading] = useState(false)
    const [mobile, setMobile] = useState({
        country_code: normalizeCc(currentPrimary?.country_code),
        number: currentPrimary?.number || ''
    })
    const [reason, setReason] = useState('HR updated worker primary login mobile')

    const handleMobileChange = (mobData) => {
        setMobile({
            country_code: normalizeCc(mobData?.country_code),
            number: mobData?.number || ''
        })
    }

    const handleSubmit = (e) => {
        e.preventDefault()

        const cleanCc = normalizeCc(mobile?.country_code)
        const cleanDigits = String(mobile?.number || '').replace(/\D/g, '')
        if (cleanDigits.length < 7) {
            dispatch(toast.push.error({ message: 'Enter a valid primary mobile number' }))
            return
        }

        setLoading(true)
        ttCv2Axios
            .put(`/worker/account/${staffId}/primary-mobile`, {
                country_code: cleanCc,
                mobile_number: cleanDigits,
                reason
            })
            .then((res) => {
                const resPrimary = res?.data?.primary_number
                const updatedPrimary = resPrimary
                    ? {
                        ...resPrimary,
                        country_code: normalizeCc(resPrimary.country_code)
                    }
                    : {
                        country_code: cleanCc,
                        number: cleanDigits,
                        verified: null
                    }
                setData((prev) => ({
                    ...prev,
                    primary_number: updatedPrimary
                }))
                dispatch(
                    toast.push.success({
                        message: 'Primary login mobile updated & synced with Central Auth'
                    })
                )
                setLoading(false)
                setModal({ status: false })
            })
            .catch((err) => {
                dispatch(
                    toast.push.error({
                        message: err?.message || 'Failed to update primary mobile number'
                    })
                )
                setLoading(false)
            })
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <p className='smallTD2'>
                Updating this number immediately updates the worker&apos;s Central Auth login mobile and signs out their active Web and Android devices.
            </p>
            <form
                onSubmit={handleSubmit}
                style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
                <MobileInput
                    onChangeFun={handleMobileChange}
                    name='primary_number'
                    value={`${normalizeCc(mobile?.country_code)}${mobile?.number || ''}`}
                    label='New Primary Login Mobile'
                    onlyCountries={['in']}
                />
                <NormalInput
                    label='Reason for change'
                    name='reason'
                    id='primary_mobile_reason'
                    value={reason}
                    onChangeFun={(e) => setReason(e.target.value)}
                    isRequired={false}
                />
                <SingleButton
                    type='submit'
                    name='Update Primary Mobile'
                    loading={loading}
                    classNames='lg btn-tertiary'
                    style={{ width: '100%' }}
                />
            </form>
        </div>
    )
}

export default UpdatePrimaryMobile
