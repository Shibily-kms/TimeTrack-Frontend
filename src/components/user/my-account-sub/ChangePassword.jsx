import React, { useState } from 'react'
import { centralAuthAxios } from '../../../config/axios'
import { toast } from '../../../redux/features/user/systemSlice'
import { RxEyeClosed, RxEyeOpen } from 'react-icons/rx'
import NormalInput from '../../common/inputs/NormalInput'
import SingleButton from '../../common/buttons/SingleButton'
import { useDispatch } from 'react-redux'

function ChangePassword({ setModal, setUserData }) {
    const [form, setForm] = useState({ current_password: '', new_password: '', confirm: '' })
    const [loading, setLoading] = useState(false)
    const [show, setShow] = useState(false)
    const dispatch = useDispatch()

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        })
    }

    const handleSubmit = (e) => {
        e.preventDefault()

        if (!form?.current_password || !form?.new_password) {
            dispatch(toast.push.error({ message: 'Enter both current and new password' }))
            return
        }

        if (form.new_password.length < 8) {
            dispatch(toast.push.error({ message: 'Password must be at least 8 characters long' }))
            return
        }

        if (!/[A-Za-z]/.test(form.new_password) || !/\d/.test(form.new_password)) {
            dispatch(toast.push.error({ message: 'Password must include both letters and numbers' }))
            return
        }

        if (form.new_password !== form.confirm) {
            dispatch(toast.push.error({ message: 'Passwords do not match' }))
            return
        }

        setLoading(true)
        centralAuthAxios.post('/password/change', {
            current_password: form.current_password,
            new_password: form.new_password,
            revoke_other_sessions: true
        }).then(() => {
            setLoading(false)
            setModal({ status: false })
            dispatch(toast.push.success({ message: 'Password updated successfully' }))
            if (setUserData) {
                setUserData((state) => ({
                    ...state,
                    last_tp_changed: new Date()
                }))
            }
        }).catch((error) => {
            dispatch(toast.push.error({ message: error.message }))
            setLoading(false)
        })
    }

    return (
        <div className="change-password-div">
            <div className="inputs">
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <NormalInput label={'Current Password'} name='current_password' id={'current'} type={show ? 'text' : 'password'}
                        onChangeFun={handleChange} value={form?.current_password} rightIcon={show ? <RxEyeOpen /> : <RxEyeClosed />}
                        rightIconAction={() => setShow(!show)} />

                    <NormalInput label={'New Password (8+ letters & numbers)'} name='new_password' id={'newPass'} type={show ? 'text' : 'password'}
                        onChangeFun={handleChange} value={form?.new_password} rightIcon={show ? <RxEyeOpen /> : <RxEyeClosed />}
                        rightIconAction={() => setShow(!show)} />

                    <NormalInput label={'Confirm Password'} name='confirm' id={'confirm'} type={show ? 'text' : 'password'}
                        onChangeFun={handleChange} value={form?.confirm} rightIcon={show ? <RxEyeOpen /> : <RxEyeClosed />}
                        rightIconAction={() => setShow(!show)} />

                    <SingleButton name={'Update Password'} loading={loading} classNames={'lg btn-tertiary'} style={{ width: '100%' }} />
                </form>
            </div>
        </div>
    )
}

export default ChangePassword
