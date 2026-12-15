import { JWT_STORAGE_KEY } from './constant';

// ----------------------------------------------------------------------

export function jwtDecode(token: string): Record<string, any> | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** Token còn hạn (có `exp` và chưa quá). */
export function isValidToken(accessToken: string) {
  const decoded = accessToken ? jwtDecode(accessToken) : null;
  return !!decoded && typeof decoded.exp === 'number' && decoded.exp > Date.now() / 1000;
}

/** Lưu/xoá access token. Header Authorization do interceptor của axios gắn. */
export function setSession(accessToken: string | null) {
  if (accessToken) sessionStorage.setItem(JWT_STORAGE_KEY, accessToken);
  else sessionStorage.removeItem(JWT_STORAGE_KEY);
}
