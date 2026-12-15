import type { AccountDrawerProps } from './components/account-drawer';

export { projectAccountLinks as _account } from 'src/project/nav';

export type AccountLinks = NonNullable<AccountDrawerProps['data']>;
