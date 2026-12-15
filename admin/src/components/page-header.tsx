import type { StackProps } from '@mui/material/Stack';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// ----------------------------------------------------------------------

export type PageHeaderProps = StackProps & {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
};

/** Tiêu đề trang + phụ đề + nút bên phải. */
export function PageHeader({ title, subtitle, action, sx, ...other }: PageHeaderProps) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      alignItems={{ xs: 'flex-start', sm: 'flex-end' }}
      justifyContent="space-between"
      sx={[{ mb: { xs: 3, md: 4 } }, ...(Array.isArray(sx) ? sx : [sx])]}
      {...other}
    >
      <div>
        <Typography variant="h4">{title}</Typography>
        {subtitle && (
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </div>
      {action && (
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          {action}
        </Stack>
      )}
    </Stack>
  );
}
