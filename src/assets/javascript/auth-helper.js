import axios from 'axios';
import Cookies from 'js-cookie';
import { getDeviceAndBrowserInfo } from './device-helpers';

const SSO_STORAGE_KEY = 'tt_pkce_sso_tx';
const DEVICE_ID_KEY = 'alliance_tt_dvc_id';

export const CENTRAL_AUTH_CLIENT_URL = (
    process.env.REACT_APP_CENTRAL_AUTH_CLIENT_URL || 'http://localhost:5174'
).replace(/\/$/, '');

export const CENTRAL_AUTH_API_URL = (
    process.env.REACT_APP_CENTRAL_AUTH_API_URL || 'http://localhost:8010'
).replace(/\/$/, '');

export const SSO_CLIENT_ID = process.env.REACT_APP_SSO_CLIENT_ID || 'timetrack-web';

export const getSsoCallbackUrl = () => {
    return process.env.REACT_APP_SSO_CALLBACK_URL || `${window.location.origin}/auth/callback`;
};

// Strictly in-memory token state (replaces legacy js-cookie _acc_tkn and _rfs_tkn)
let inMemoryAccessToken = null;
let inMemoryCsrfToken = null;
let inMemorySessionId = null;
let inFlightRefresh = null;
let ssoRedirectInFlight = false;

export const getAccessToken = () => inMemoryAccessToken;
export const getCsrfToken = () => inMemoryCsrfToken;
export const getCurrentSessionId = () => inMemorySessionId;
export const hasActiveMemoryToken = () => Boolean(inMemoryAccessToken);

export const setMemorySession = ({ accessToken, csrfToken, sessionId }) => {
    inMemoryAccessToken = accessToken || null;
    if (csrfToken) inMemoryCsrfToken = csrfToken;
    if (sessionId) inMemorySessionId = sessionId;
};

export const clearLegacyCookies = () => {
    const names = ['_acc_tkn', '_rfs_tkn', 'DVC_ID', 'logged_in'];
    names.forEach((name) => {
        Cookies.remove(name, { path: '/' });
        Cookies.remove(name, { path: '/', domain: '.alliancewatersolutions.com' });
    });
};

export const clearMemorySession = () => {
    inMemoryAccessToken = null;
    inMemorySessionId = null;
    clearLegacyCookies();
};

const base64UrlEncode = (uint8Array) => {
    let binary = '';
    for (let i = 0; i < uint8Array.byteLength; i += 1) {
        binary += String.fromCharCode(uint8Array[i]);
    }
    return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const getOrCreateBrowserDeviceId = () => {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id || id.length < 8) {
        const bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        id = base64UrlEncode(bytes);
        localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
};

export const buildCentralDevicePayload = async () => {
    let legacyInfo = {};
    try {
        legacyInfo = (await getDeviceAndBrowserInfo()) || {};
    } catch {
        legacyInfo = {};
    }

    const browserName = legacyInfo?.browser?.name || 'Browser';
    const osName = legacyInfo?.os?.name || 'Desktop';

    return {
        device_id: getOrCreateBrowserDeviceId(),
        device_name: `${browserName} on ${osName}`,
        platform: 'WEB',
        app_id: SSO_CLIENT_ID,
        browser_name: browserName,
        browser_version: legacyInfo?.browser?.version || undefined,
        os_name: osName,
        os_version: legacyInfo?.os?.version || undefined
    };
};

export const ensureCentralCsrfToken = async () => {
    if (inMemoryCsrfToken) return inMemoryCsrfToken;
    const { data } = await axios.get(`${CENTRAL_AUTH_API_URL}/v1/auth/csrf`, {
        withCredentials: true
    });
    inMemoryCsrfToken = data?.data?.csrf_token || null;
    return inMemoryCsrfToken;
};

/**
 * Attempts a single-flight silent refresh against Central Auth using the HttpOnly refresh cookie.
 */
export const silentRefreshAccessToken = async () => {
    if (inFlightRefresh) return inFlightRefresh;

    inFlightRefresh = (async () => {
        try {
            const csrf = await ensureCentralCsrfToken();
            const { data } = await axios.post(
                `${CENTRAL_AUTH_API_URL}/v1/auth/refresh`,
                { audience: 'timetrack' },
                {
                    withCredentials: true,
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Client-Platform': 'WEB',
                        'X-Auth-Token-Delivery': 'cookie',
                        ...(csrf ? { 'X-CSRF-Token': csrf } : {})
                    }
                }
            );

            const payload = data?.data;
            if (payload?.access_token) {
                setMemorySession({
                    accessToken: payload.access_token,
                    csrfToken: payload.csrf_token,
                    sessionId: payload.session?.session_id
                });
                return payload;
            }
            clearMemorySession();
            return null;
        } catch {
            clearMemorySession();
            return null;
        } finally {
            inFlightRefresh = null;
        }
    })();

    return inFlightRefresh;
};

/**
 * Initiates OAuth2 Authorization Code + PKCE (S256) redirect to `alliance-auth-client`.
 */
export const startPkceSsoRedirect = async ({
    returnTo = null,
    targetScreen = '/sso/authorize'
} = {}) => {
    if (ssoRedirectInFlight) return;
    ssoRedirectInFlight = true;

    const verifierBytes = new Uint8Array(32);
    window.crypto.getRandomValues(verifierBytes);
    const codeVerifier = base64UrlEncode(verifierBytes);

    const encoded = new TextEncoder().encode(codeVerifier);
    const digest = await window.crypto.subtle.digest('SHA-256', encoded);
    const codeChallenge = base64UrlEncode(new Uint8Array(digest));

    const stateBytes = new Uint8Array(16);
    window.crypto.getRandomValues(stateBytes);
    const state = base64UrlEncode(stateBytes);

    const currentPath =
        returnTo ||
        (window.location.pathname.startsWith('/auth')
            ? '/?page=home'
            : `${window.location.pathname}${window.location.search}`);

    const callbackUrl = getSsoCallbackUrl();

    sessionStorage.setItem(
        SSO_STORAGE_KEY,
        JSON.stringify({
            codeVerifier,
            state,
            redirectUri: callbackUrl,
            returnTo: currentPath,
            createdAt: Date.now()
        })
    );

    const url = new URL(`${CENTRAL_AUTH_CLIENT_URL}${targetScreen}`);
    url.searchParams.set('client_id', SSO_CLIENT_ID);
    url.searchParams.set('redirect_uri', callbackUrl);
    url.searchParams.set('code_challenge', codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('state', state);

    window.location.replace(url.toString());
};

/**
 * Completes the `/auth/callback` PKCE S256 token exchange against Central Auth API.
 */
export const exchangePkceCallbackCode = async ({ code, state }) => {
    const rawTx = sessionStorage.getItem(SSO_STORAGE_KEY);
    sessionStorage.removeItem(SSO_STORAGE_KEY);

    if (!rawTx) {
        throw new Error('SSO session expired or missing. Please sign in again.');
    }

    let tx = null;
    try {
        tx = JSON.parse(rawTx);
    } catch {
        throw new Error('Corrupted SSO state. Please sign in again.');
    }

    if (!state || tx.state !== state) {
        throw new Error('SSO state mismatch detected. Sign-in aborted for security.');
    }

    const device = await buildCentralDevicePayload();

    const { data } = await axios.post(
        `${CENTRAL_AUTH_API_URL}/v1/auth/sso/token`,
        {
            grant_type: 'authorization_code',
            code,
            code_verifier: tx.codeVerifier,
            client_id: SSO_CLIENT_ID,
            redirect_uri: tx.redirectUri || getSsoCallbackUrl(),
            device
        },
        {
            withCredentials: true,
            headers: {
                'Content-Type': 'application/json',
                'X-Client-Platform': 'WEB',
                'X-Auth-Token-Delivery': 'cookie'
            }
        }
    );

    const result = data?.data;
    if (!result?.access_token) {
        throw new Error('Failed to obtain access token from Central Auth');
    }

    setMemorySession({
        accessToken: result.access_token,
        csrfToken: result.csrf_token,
        sessionId: result.session?.session_id
    });

    return {
        authData: result,
        returnTo: tx.returnTo || '/?page=home'
    };
};

export const logoutFromCentralAuth = async () => {
    try {
        const csrf = await ensureCentralCsrfToken();
        await axios.post(
            `${CENTRAL_AUTH_API_URL}/v1/auth/logout`,
            {},
            {
                withCredentials: true,
                headers: {
                    'Content-Type': 'application/json',
                    'X-Client-Platform': 'WEB',
                    ...(csrf ? { 'X-CSRF-Token': csrf } : {})
                }
            }
        );
    } catch {
        // Proceed with local cleanup even if network call fails
    } finally {
        clearMemorySession();
    }
};
