import React, { useEffect, useState } from 'react'
import './add-staff.scss'
import { adminAxios, ttCv2Axios } from '../../../config/axios'
import { setAdminActivePage, toast } from '../../../redux/features/user/systemSlice'
import NormalInput from '../../../components/common/inputs/NormalInput';
import SelectInput from '../../../components/common/inputs/SelectInput'
import SingleButton from '../../../components/common/buttons/SingleButton';
import AlertBox from '../../../components/common/alert/AlertBox';
import MobileInput from '../../../components/common/inputs/MobileInput';
import { createStaffFormValidation } from '../../../assets/javascript/validation-functions';
import { useDispatch } from 'react-redux';
import { PiDotFill } from "react-icons/pi";
import {
    work_modes,
    e_types,
    primary_relative_relationships,
    secondary_relative_relationships
} from '../../../assets/javascript/const-data';
import { useNavigate } from 'react-router-dom';


const AddStaff = ({ setPageHead }) => {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const [form, setForm] = useState({ app_access_enabled: true })
    const [designations, setDesignations] = useState([])
    const [workMode, setWorkMode] = useState([])
    const [eType, setETypes] = useState([])
    const [loading, setLoading] = useState('')
    const months = ['Jun', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

    const genderList = [
        { option: 'Select...', value: "" },
        { option: 'Male', value: "Male" },
        { option: 'Female', value: "Female" },
        { option: 'Other', value: "Other" },
    ]

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        })
    }

    const handleMobileNumber = (mobData) => {
        const cleanCc = mobData?.country_code
            ? String(mobData.country_code).replace(/^\++/, '')
            : '91'
        setForm({
            ...form,
            [mobData.name]: mobData?.number
                ? {
                    country_code: cleanCc,
                    number: mobData?.number || null
                }
                : undefined
        })
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        setLoading('submit')

        const validation = createStaffFormValidation(form)
        if (validation) {
            dispatch(toast.push[validation[0]]({ message: validation[1] }))
            setLoading('')
            return
        }

        const buildRelativeEntry = (type, nameKey, relationshipKey, otherKey, numberKey, label) => {
            const name = (form[nameKey] || '').trim()
            const selectedRelationship = form[relationshipKey] || ''
            const relationship = selectedRelationship === 'Other'
                ? (form[otherKey] || '').trim()
                : selectedRelationship
            const phone = form[numberKey] || {}
            const number = String(phone.number || '').trim()
            const country_code = phone.country_code
                ? String(phone.country_code).replace(/^\++/, '')
                : '91'

            const hasAny = Boolean(name || selectedRelationship || (form[otherKey] || '').trim() || number)
            if (!hasAny) return { entry: null, error: null }
            if (selectedRelationship === 'Other' && !relationship) {
                return { entry: null, error: `Specify the ${label} relationship` }
            }
            if (!name || !relationship || !number) {
                return { entry: null, error: `Complete ${label} full name, relationship, and mobile number` }
            }
            return {
                entry: { type, name, relationship, country_code, number },
                error: null
            }
        }

        const primaryRel = buildRelativeEntry(
            'primary',
            'primary_relative_name',
            'primary_relative_relationship',
            'primary_relative_relationship_other',
            'primary_relative_number',
            'primary relative'
        )
        if (primaryRel.error) {
            dispatch(toast.push.error({ message: primaryRel.error }))
            setLoading('')
            return
        }

        const secondaryRel = buildRelativeEntry(
            'secondary',
            'secondary_relative_name',
            'secondary_relative_relationship',
            'secondary_relative_relationship_other',
            'secondary_relative_number',
            'secondary contact'
        )
        if (secondaryRel.error) {
            dispatch(toast.push.error({ message: secondaryRel.error }))
            setLoading('')
            return
        }

        const relative_contacts = [primaryRel.entry, secondaryRel.entry].filter(Boolean)

        ttCv2Axios.post('/worker/new-account', {
            ...form,
            app_access_enabled: form.app_access_enabled !== false,
            ...(relative_contacts.length ? { relative_contacts } : {}),
            ...(primaryRel.entry ? { relative_contact: primaryRel.entry } : {})
        }).then(() => {
            dispatch(toast.push.success({ message: 'New account created' }))
            navigate('/admin/staff-list')
        }).catch((error) => {
            dispatch(toast.push.error({ message: error.message }))
            setLoading('')
        })
    }

    useEffect(() => {
        adminAxios.get('/designations').then((response) => {
            setDesignations(response?.data?.map((single) => ({ option: single.designation, value: single._id })) || [])
        })
        setWorkMode(work_modes.map((a) => ({ option: a, value: a })) || [])
        setETypes(e_types.map((a) => ({ option: a, value: a })) || [])

        setPageHead({ title: 'Create staff account' })
        dispatch(setAdminActivePage('staff-list'))
        // eslint-disable-next-line
    }, [])


    return (
        <div className='add-staff-page'>
            <AlertBox messages={[
                <><span><PiDotFill /> <b>Primary Phone Number:</b> Ensure a valid primary phone number is entered, as this number will be used to send OTPs for account verification.</span><br></br></>,
                <><span><PiDotFill /> <b>Official Phone Number:</b> This number will be used to display on customer side and send official information via SMS or Whatsapp.</span><br></br></>,
                <><span><PiDotFill /> <b>Account Activation :</b> Once created, the worker activates their account via One-Time OTP verification on the Central Sign-In / Activation page and creates their own strong password.</span><br></br></>,
            ]} />
            <div className="boarder">
                <form action="" onSubmit={handleSubmit}>
                    <div className="section-title-div">
                        <h3>About Staff</h3>
                    </div>
                    <div className="sections">
                        <NormalInput name='first_name' id={'first_name'} value={form?.first_name} onChangeFun={handleChange} label='First Name' />
                        <NormalInput name='last_name' id={'last_name'} value={form?.last_name} onChangeFun={handleChange} label='Last Name' />
                        <SelectInput name='gender' id={'gender'} values={genderList} onChangeFun={handleChange} label='Gender' />
                        <NormalInput name='dob' id={'dob'} type='date' value={form?.dob} onChangeFun={handleChange} label='Date of Birth' max={`${new Date().getFullYear() - 18}-12-31`} />

                        <NormalInput name='address' id={'address'} value={form?.address} onChangeFun={handleChange} label='Address' isRequired={false} />
                        <NormalInput name='place' id={'place'} value={form?.place} onChangeFun={handleChange} label='Place' isRequired={false} />
                        <NormalInput name='post' id={'post'} value={form?.post} onChangeFun={handleChange} label='Post office' isRequired={false} />
                        <NormalInput name='pin_code' id={'pin_code'} type='number' value={form?.pin_code} onChangeFun={handleChange}
                            label='Pin / Zip Code' isRequired={false} />
                        <NormalInput name='district' id={'district'} value={form?.district} onChangeFun={handleChange} label='District' isRequired={false} />
                        <NormalInput name='state' id={'state'} value={form?.state} onChangeFun={handleChange} label='State' isRequired={false} />

                    </div>

                    <div className="section-title-div"><h3>Mobile numbers</h3></div>
                    <div className="sections">
                        <MobileInput onChangeFun={handleMobileNumber} name='primary_number' value={`${form?.primary_number?.country_code}${form?.primary_number?.number}`}
                            label='Primary number' onlyCountries={['in']} />
                        <MobileInput onChangeFun={handleMobileNumber} name='secondary_number' value={`${form?.secondary_number?.country_code}${form?.secondary_number?.number}`}
                            label='Secondary number' onlyCountries={['in']} isRequired={false} />
                        <MobileInput onChangeFun={handleMobileNumber} name='official_number' value={`${form?.official_number?.country_code}${form?.official_number?.number}`}
                            label='Official number' onlyCountries={['in']} isRequired={false} />
                    </div>

                    <div className="section-title-div">
                        <h3>Relative contacts</h3>
                        <p className='smallTD1' style={{ margin: '6px 0 0' }}>
                            Relative mobile numbers are not used for verification. Any country code and number can be entered.
                        </p>
                    </div>
                    <div className="relative-subheading"><h4>Primary relative</h4></div>
                    <div className="sections">
                        <NormalInput name="primary_relative_name" id="primary_relative_name" label="Full name"
                            value={form.primary_relative_name || ''} onChangeFun={handleChange} maxLength={100} isRequired={false} />
                        <div className='input-model-div select-input'>
                            <div>
                                <select value={form.primary_relative_relationship || ''} name="primary_relative_relationship"
                                    id="primary_relative_relationship" onChange={handleChange}>
                                    <option value="">Select...</option>
                                    {primary_relative_relationships.map((option) => (
                                        <option key={option} value={option}>{option}</option>
                                    ))}
                                </select>
                                <label htmlFor="primary_relative_relationship">Relationship</label>
                            </div>
                        </div>
                        {form.primary_relative_relationship === 'Other' && (
                            <NormalInput name="primary_relative_relationship_other" id="primary_relative_relationship_other"
                                label="Specify relationship" value={form.primary_relative_relationship_other || ''}
                                onChangeFun={handleChange} maxLength={50} isRequired={false} />
                        )}
                        <MobileInput name="primary_relative_number" label="Mobile number"
                            value={form.primary_relative_number?.number
                                ? String(form.primary_relative_number.country_code || '91').replace(/^\++/, '') + form.primary_relative_number.number
                                : ''}
                            onChangeFun={handleMobileNumber} isRequired={false} enableSearch />
                    </div>

                    <div className="relative-subheading"><h4>Secondary contact (optional)</h4></div>
                    <div className="sections">
                        <NormalInput name="secondary_relative_name" id="secondary_relative_name" label="Full name"
                            value={form.secondary_relative_name || ''} onChangeFun={handleChange} maxLength={100} isRequired={false} />
                        <div className='input-model-div select-input'>
                            <div>
                                <select value={form.secondary_relative_relationship || ''} name="secondary_relative_relationship"
                                    id="secondary_relative_relationship" onChange={handleChange}>
                                    <option value="">Select...</option>
                                    {secondary_relative_relationships.map((option) => (
                                        <option key={option} value={option}>{option}</option>
                                    ))}
                                </select>
                                <label htmlFor="secondary_relative_relationship">Relationship</label>
                            </div>
                        </div>
                        {form.secondary_relative_relationship === 'Other' && (
                            <NormalInput name="secondary_relative_relationship_other" id="secondary_relative_relationship_other"
                                label="Specify relationship" value={form.secondary_relative_relationship_other || ''}
                                onChangeFun={handleChange} maxLength={50} isRequired={false} />
                        )}
                        <MobileInput name="secondary_relative_number" label="Mobile number"
                            value={form.secondary_relative_number?.number
                                ? String(form.secondary_relative_number.country_code || '91').replace(/^\++/, '') + form.secondary_relative_number.number
                                : ''}
                            onChangeFun={handleMobileNumber} isRequired={false} enableSearch />
                    </div>

                    <div className="section-title-div">
                        <h3>About Profession</h3>
                    </div>
                    <div className="sections">
                        <SelectInput name='designation' id={'designation'} values={designations} onChangeFun={handleChange} label='Designation'
                            firstOption={{ option: 'Select...', value: '' }} />
                        <NormalInput name='sid' id={'sid'} value={form?.sid} onChangeFun={handleChange} label='Staff ID (SRL NO)' />
                        <NormalInput label='Monthly Salary' name='current_salary' type='number' id={'current_salary'} value={form?.current_salary}
                            min={'0'} onChangeFun={handleChange} />
                        <NormalInput label={`Working Days (${months[new Date().getMonth()]})`} name='current_working_days' type='number' id={'current_working_days'} value={form?.current_working_days}
                            max={'31'} min={'0'} onChangeFun={handleChange} />
                        <NormalInput label='Hours in a Day (HH:MM)' name='current_working_time' id={'current_working_time'} value={form?.current_working_time}
                            pattern="([01][0-9]|2[0-3]):[0-5][0-9]" onChangeFun={handleChange} />
                        <NormalInput name='join_date' id={'join_date'} type='date' value={form?.join_date} onChangeFun={handleChange} label='Join Date' />
                        <SelectInput name='work_mode' id={'work_mode'} values={workMode} onChangeFun={handleChange} label='Work mode'
                            firstOption={{ option: 'Select...', value: '' }} />
                        <SelectInput name='e_type' id={'e_type'} values={eType} onChangeFun={handleChange} label='Employment type'
                            firstOption={{ option: 'Select...', value: '' }} />
                    </div>

                    <div className="section-title-div">
                        <h3>App & Software Access</h3>
                    </div>
                    <div className="sections">
                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                            <input
                                type="checkbox"
                                name="app_access_enabled"
                                checked={form.app_access_enabled !== false}
                                onChange={(e) => setForm({ ...form, app_access_enabled: e.target.checked })}
                            />
                            <span>Allow app / software login (turn off for non-app staff)</span>
                        </label>
                        <p className='smallTD1' style={{ gridColumn: '1 / -1', margin: 0 }}>
                            {form.app_access_enabled === false
                                ? 'No OTP will be sent. This primary phone number remains reserved so no other staff account can use it.'
                                : 'The staff member activates their account using an OTP when they try to sign in.'}
                        </p>
                    </div>

                    <div className="actions">
                        <SingleButton name={'Create Account'} classNames={'xl btn-tertiary'} type={'submit'} loading={loading === 'submit'} />
                    </div>

                    <p className='smallTD1'>
                        The Staff Creation Form, managed by HR, collects essential information, including personal details, work-related data,
                        and account authentication credentials like the primary phone number and password. This form ensures that all necessary
                        staff information is securely gathered and organized, streamlining the onboarding process and supporting efficient HR
                        operations. It is a crucial tool for maintaining accurate employee records and ensuring secure access to staff accounts.
                    </p>
                </form>
            </div>
        </div>
    )
}

export default AddStaff
