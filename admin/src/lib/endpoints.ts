import { projectAuthEndpoints } from 'src/project/api/endpoints';

// ----------------------------------------------------------------------
// Endpoint mà lõi (auth, upload) cần. Dự án khai báo trong src/project/api/endpoints.ts.
//
// Hợp đồng backend mà lõi giả định:
//   POST signIn   { username, password }  ->  { accessToken, refreshToken?, user? }
//   GET  me       (Authorization)         ->  { user } hoặc user
//   POST refresh  { refreshToken }        ->  { accessToken }          (tuỳ chọn)
//   POST upload   multipart "image"       ->  { image: string }        (tuỳ chọn)

export type AuthEndpoints = {
  signIn: string;
  me: string;
  refresh?: string;
  uploadImage?: string;
};

export const coreEndpoints = {
  auth: {
    signIn: projectAuthEndpoints.signIn,
    me: projectAuthEndpoints.me,
    refresh: projectAuthEndpoints.refresh,
  },
  upload: {
    images: projectAuthEndpoints.uploadImage ?? '/upload/images',
  },
};
