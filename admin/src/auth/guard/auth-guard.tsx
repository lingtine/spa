import { useState, useEffect } from 'react';

import { paths } from 'src/routes/paths';
import { useRouter, usePathname } from 'src/routes/hooks';

import { CONFIG } from 'src/global-config';

import { SplashScreen } from 'src/components/loading-screen';

import { useAuthContext } from '../hooks';

// ----------------------------------------------------------------------

type AuthGuardProps = {
  children: React.ReactNode;
};

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();

  const { authenticated, loading } = useAuthContext();

  const [isChecking, setIsChecking] = useState(!CONFIG.auth.skip);

  useEffect(() => {
    if (CONFIG.auth.skip || loading) return;

    if (!authenticated) {
      const query = new URLSearchParams({ returnTo: pathname }).toString();
      router.replace(`${paths.auth.jwt.signIn}?${query}`);
      return;
    }

    setIsChecking(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated, loading]);

  if (isChecking) return <SplashScreen />;

  return <>{children}</>;
}
