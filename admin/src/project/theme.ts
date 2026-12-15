import type { ThemeConfig } from 'src/theme/theme-config';

// ----------------------------------------------------------------------
// Màu thương hiệu Sen Spa (jade, khớp với web/src/app/globals.css).

export const projectTheme: {
  palette?: Partial<ThemeConfig['palette']>;
  fontFamily?: Partial<ThemeConfig['fontFamily']>;
} = {
  palette: {
    primary: {
      lighter: '#D3EBE3',
      light: '#5FA592',
      main: '#1F6F5C',
      dark: '#165445',
      darker: '#0B3329',
      contrastText: '#FFFFFF',
    },
  },
};
