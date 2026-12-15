import { projectPaths } from 'src/project/paths';

// ----------------------------------------------------------------------

const ROOTS = {
  AUTH: '/auth',
  DASHBOARD: '/dashboard',
};

export const paths = {
  auth: {
    jwt: {
      signIn: `${ROOTS.AUTH}/jwt/sign-in`,
    },
  },
  dashboard: {
    root: ROOTS.DASHBOARD,
    ...projectPaths(ROOTS.DASHBOARD),
  },
  page404: '/404',
};
