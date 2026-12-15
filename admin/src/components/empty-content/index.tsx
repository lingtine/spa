import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

// ----------------------------------------------------------------------

interface EmptyContentProps {
  title: string;
  description?: string;
  img?: React.ReactNode;
  sx?: object;
}

export default function EmptyContent({ title, description, img, sx }: EmptyContentProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        p: 5,
        ...sx,
      }}
    >
      {img && <Box sx={{ mb: 3 }}>{img}</Box>}

      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>

      {description && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {description}
        </Typography>
      )}
    </Box>
  );
}
