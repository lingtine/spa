import axios from 'src/lib/axios';
import { coreEndpoints } from 'src/lib/endpoints';

import { setSession } from './utils';
import { REFRESH_STORAGE_KEY } from './constant';

// ----------------------------------------------------------------------

export type SignInParams = {
  username: string;
  password: string;
};

/** Đăng nhập; lưu token vào sessionStorage. Ném ApiError nếu sai. */
export const signInWithPassword = async ({ username, password }: SignInParams): Promise<void> => {
  const res = await axios.post(coreEndpoints.auth.signIn, { username, password });
  const { accessToken, refreshToken } = res.data;

  if (!accessToken) throw new Error('Access token not found in response');

  if (refreshToken) sessionStorage.setItem(REFRESH_STORAGE_KEY, refreshToken);
  else sessionStorage.removeItem(REFRESH_STORAGE_KEY);

  setSession(accessToken);
};

/** Lấy thông tin người dùng hiện tại; chấp nhận cả `{ user }` lẫn object user trần. */
export const getUserProfile = async (): Promise<Record<string, any>> => {
  const res = await axios.get(coreEndpoints.auth.me);
  return res.data?.user ?? res.data;
};

export const signOut = async (): Promise<void> => {
  sessionStorage.removeItem(REFRESH_STORAGE_KEY);
  setSession(null);
};
