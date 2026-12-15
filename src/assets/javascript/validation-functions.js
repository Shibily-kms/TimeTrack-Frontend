export const createStaffFormValidation = (data) => {
    if ([data.first_name, data.last_name, data.sid, data.current_working_time].some((value) => value?.startsWith(' '))) {
        return ['error', 'Space is not accepted as the first character']
    }

    const primary = data?.primary_number
    const secondary = data?.secondary_number
    const code = (phone) => String(phone?.country_code || '91').replace(/^\++/, '')
    if (!/^\d{7,14}$/.test(primary?.number || '')) {
        return ['error', 'Enter a valid primary number']
    }
    if (secondary?.number === primary.number && code(secondary) === code(primary)) {
        return ['error', 'The primary and secondary numbers cannot be the same']
    }
    return false
}

export const prospectCUValidation = (data) => {
    const textRegex = /^[A-Za-z0-9\s]*$/;
    const letterRegex = /^[A-Za-z\s]*$/;


    if (!letterRegex.test(data?.first_name)) {
        return [false, 'First name can only contain letters']
    }
    if (!letterRegex.test(data?.last_name)) {
        return [false, 'Last name can only contain letters']
    }
    if (!textRegex.test(data?.address)) {
        return [false, 'Address can only contain letters']
    }
    if (!textRegex.test(data?.place)) {
        return [false, 'Place can only contain letters']
    }
    if (!textRegex.test(data?.land_mark)) {
        return [false, 'Land mark can only contain letters']
    }

    return [true]

}
