export interface RegisterPayload {
    name: string;
    email: string;
    phone_number: string;
    password: string;
    continente_id?: string;
}

export interface LoginPayload {
    identifier: string;
    password: string;
}

interface LoginResponse {
    id: number;
    name: string;
    user_kind: string;
}

interface AuthData {
    id?: number;
    name: string;
    user_kind: string;
    auth_timeout: Date;
}

export interface BreederSetupPayload {
    description?: string;
    website?: string;
}

const AUTH_STORAGE = 'auth';

const API_BASE = '/api';

async function parseApiResponse<T>(response: Response): Promise<T> {
    if (response.ok) {
        if (response.status === 204) {
            return undefined as T;
        }

        const contentType = response.headers.get('content-type') || '';
        const responseText = await response.text();

        if (!responseText.trim()) {
            return undefined as T;
        }

        if (contentType.includes('application/json')) {
            return JSON.parse(responseText) as T;
        }

        return responseText as T;
    }

    const fallbackMessage = `Request failed with status ${response.status}`;

    const responseText = await response.text();

    if (!responseText.trim()) {
        throw new Error(fallbackMessage);
    }

    try {
        const errorBody = JSON.parse(responseText);
        const detail = errorBody?.detail;
        if (typeof detail === 'string' && detail.trim()) {
            throw new Error(detail);
        }
    } catch (error) {
        // If response is not JSON, fall through and throw the raw text below
        // Do not rethrow JSON parse errors here to avoid masking server text responses
    }

    if (responseText.trim()) {
        throw new Error(responseText);
    }

    throw new Error(fallbackMessage);
}

async function postWithAccessToken<T>(path: string, body?: unknown): Promise<T> {
    const response = await fetch(`${API_BASE}${path}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            credentials: 'include'
        },
        body: body ? JSON.stringify(body) : undefined
    });

    return parseApiResponse<T>(response);
}

export function clearAuthData(): void {
    localStorage.removeItem(AUTH_STORAGE);
}

export function getAuthData(): AuthData | null {
    try {
        const _auth = localStorage.getItem(AUTH_STORAGE);
        if (!_auth) return null;
        const auth: AuthData = JSON.parse(_auth) as AuthData;
        if (new Date() >= new Date(auth.auth_timeout)) {
            clearAuthData();
            return null;
        }
        return auth;
    } catch {
        return null;
    }
}

function setAuthData(data: AuthData): void {
    localStorage.setItem(AUTH_STORAGE, JSON.stringify({
        id: data.id,
        name: data.name,
        user_kind: data.user_kind,
        auth_timeout: data.auth_timeout.toString()
    }));
}

export function isAuthenticated(): boolean {
    return getAuthData() !== null;
}

export async function registerUser(payload: RegisterPayload): Promise<void> {
    const response = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    await parseApiResponse<void>(response);
}

export async function loginUser(payload: LoginPayload): Promise<boolean> {
    const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    try {
        const expiration = new Date((new Date(Date.now())).getTime() + 7 * 24 * 3600 * 1000); // 7 days from now
        const auth = await parseApiResponse<LoginResponse>(response);
        if (auth === undefined) throw new Error('Login failed: No response body');
        setAuthData({
            id: auth.id,
            name: auth.name,
            user_kind: auth.user_kind,
            auth_timeout: expiration
        });
        return true;
    } catch (error) {
        console.error('Login error:', error);
    }
    return false;
}

export async function setupBreeder(payload: BreederSetupPayload): Promise<{ message: string }> {
    return postWithAccessToken<{ message: string }>('/breeders/setup', payload);
}

export async function getFavorites(): Promise<Array<any>> {
    const response = await fetch(`${API_BASE}/users/me/favorites`, {
        method: 'GET',
        credentials: 'include'
    });
    return parseApiResponse<Array<any>>(response);
}

export async function addFavorite(litterId: number): Promise<void> {
    const response = await fetch(`${API_BASE}/users/me/favorites/${litterId}`, {
        method: 'POST',
        credentials: 'include'
    });
    await parseApiResponse<void>(response);
    // Notify other UI parts that favorites changed
    try {
        window.dispatchEvent(new CustomEvent('favorites:changed'));
    } catch (e) {
        // ignore in non-browser environments
    }
}

export async function removeFavorite(litterId: number): Promise<void> {
    const response = await fetch(`${API_BASE}/users/me/favorites/${litterId}`, {
        method: 'DELETE',
        credentials: 'include'
    });
    await parseApiResponse<void>(response);
    try {
        window.dispatchEvent(new CustomEvent('favorites:changed'));
    } catch (e) {
        // ignore
    }
}

export async function getMyAdoptionRequests(): Promise<Array<any>> {
    const response = await fetch(`${API_BASE}/adoptions/me/requests`, {
        method: 'GET',
        credentials: 'include'
    });
    return parseApiResponse<Array<any>>(response);
}

export async function createAdoptionRequest(petId: number): Promise<any> {
    const response = await fetch(`${API_BASE}/adoptions/requests`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ pet_id: petId })
    });
    const data = await parseApiResponse<any>(response);
    try {
        window.dispatchEvent(new CustomEvent('adoptions:changed'));
    } catch (e) {
        // ignore
    }
    return data;
}

export async function cancelAdoptionRequest(requestId: number): Promise<void> {
    const response = await fetch(`${API_BASE}/adoptions/requests/${requestId}`, {
        method: 'DELETE',
        credentials: 'include'
    });
    await parseApiResponse<void>(response);
    try {
        window.dispatchEvent(new CustomEvent('adoptions:changed'));
    } catch (e) {
        // ignore
    }
}

export async function getBreederAdoptionRequests(): Promise<Array<any>> {
    const response = await fetch(`${API_BASE}/adoptions/breeders/me/requests`, {
        method: 'GET',
        credentials: 'include'
    });
    return parseApiResponse<Array<any>>(response);
}

export async function acceptAdoptionRequest(requestId: number): Promise<void> {
    const response = await fetch(`${API_BASE}/adoptions/breeders/me/requests/${requestId}/accept`, {
        method: 'POST',
        credentials: 'include'
    });
    await parseApiResponse<void>(response);
    try {
        window.dispatchEvent(new CustomEvent('adoptions:changed'));
    } catch (e) {
        // ignore
    }
}

export async function rejectAdoptionRequest(requestId: number): Promise<void> {
    const response = await fetch(`${API_BASE}/adoptions/breeders/me/requests/${requestId}/reject`, {
        method: 'POST',
        credentials: 'include',
    });
    await parseApiResponse<void>(response);
    try {
        window.dispatchEvent(new CustomEvent('adoptions:changed'));
    } catch (e) {
        // ignore
    }
}