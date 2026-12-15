import type { Variants } from 'framer-motion';

// ----------------------------------------------------------------------

export const varPath = (props?: Record<string, any>): Variants => {
  // Kiểu lỏng có chủ đích: spread TargetAndTransition làm TS báo "union too complex".
  const animate: any = {
    fillOpacity: [0, 0, 1],
    pathLength: [1, 0.4, 0],
    ...props,
    transition: { duration: 2, ease: [0.43, 0.13, 0.23, 0.96], ...props?.transition },
  };
  return { animate };
};
