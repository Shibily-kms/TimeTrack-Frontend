const getDummyProfileImagePath = (name) => {
    const firstLetter = name?.charAt(0)?.toUpperCase();

    if (firstLetter) {
        try {
            return require(`../images/profile-tamp/${firstLetter}.png`);
        } catch (error) {
            return require('../images/profile-tamp/common.png');
        }
    }
    return require('../images/profile-tamp/common.png');
};

const getUserProfileImagePath = (name, profileImage = null, size = 'small') => {
    if (profileImage) {
        if (typeof profileImage === 'string' && profileImage.trim()) {
            return profileImage.trim();
        }
        if (typeof profileImage === 'object') {
            const fallbackOrder = [size, 'medium', 'small', 'full'];
            for (const key of fallbackOrder) {
                if (typeof profileImage[key] === 'string' && profileImage[key].trim()) {
                    return profileImage[key].trim();
                }
            }
        }
    }

    return getDummyProfileImagePath(name);
};

const hasCustomProfileImage = (profileImage) => {
    if (!profileImage) return false;
    if (typeof profileImage === 'string') return Boolean(profileImage.trim());
    if (typeof profileImage === 'object') {
        return Boolean(profileImage.small || profileImage.medium || profileImage.full);
    }
    return false;
};

const findAgeFromDate = (birthDateIso) => {
    const birthDate = new Date(birthDateIso);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }

    return age;
};

const joinStringsFromArray = (arr) => {
    if (arr.length === 0) return "";
    if (arr.length === 1) return arr[0];
    if (arr.length === 2) return `${arr[0]} and ${arr[1]}`;
    return `${arr.slice(0, -1).join(", ")} and ${arr[arr.length - 1]}`;
};

export {
    getDummyProfileImagePath,
    getUserProfileImagePath,
    hasCustomProfileImage,
    findAgeFromDate,
    joinStringsFromArray,
};
