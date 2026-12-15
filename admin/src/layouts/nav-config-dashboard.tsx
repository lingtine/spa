import type { NavSectionProps } from 'src/components/nav-section';

import { CONFIG } from 'src/global-config';

import { SvgColor } from 'src/components/svg-color';

// ----------------------------------------------------------------------

/** Icon menu từ public/assets/icons/navbar/<name>.svg */
export const navIcon = (name: string) => (
  <SvgColor src={`${CONFIG.assetsDir}/assets/icons/navbar/${name}.svg`} />
);

export type NavData = NavSectionProps['data'];

/** Menu do dự án khai báo trong src/project/nav.tsx */
export { useProjectNavData as useNavData } from 'src/project/nav';
