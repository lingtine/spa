import { styled } from '@mui/material/styles';
import type { TypographyProps } from '@mui/material/Typography';
import Typography from '@mui/material/Typography';
import { keyframes } from '@mui/system'; // Import keyframes utility

// Define the keyframes for the gradient animation
const gradientAnimation = keyframes`
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
`;

// Define the base styles for the animated gradient text
const AnimatedGradientTypographyRoot = styled(Typography)(({ theme }) => ({
  // Choose gradient colors suitable for the project theme
  // Example: Blues and Purples
  // background: `linear-gradient(to right, ${theme.palette.primary.main}, ${theme.palette.secondary.main}, #8A2BE2, ${theme.palette.primary.main})`,
  // Example: Blues and Greens (might fit map theme)
  background: 'linear-gradient(to right, #4facfe 0%, #00f2fe 50%, #4facfe 100%)',
  // Example: Sunset/Warm (if it fits your branding)
  // background: 'linear-gradient(to right, #ff7e5f, #feb47b)',

  backgroundSize: '200% auto', // Make the gradient larger than the text area
  color: 'transparent', // Make the text itself transparent
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text', // Vendor prefix for compatibility
  WebkitTextFillColor: 'transparent', // Vendor prefix for compatibility
  animation: `${gradientAnimation} 4s linear infinite`, // Apply the animation
  display: 'inline-block', // Ensures background clipping works correctly
}));

// Define the props for our component, extending TypographyProps
interface AnimatedGradientTypographyProps extends TypographyProps {
  title: string; // Explicitly require title
}

// The actual component that uses the styled root
const AnimatedGradientTypography: React.FC<AnimatedGradientTypographyProps> = ({
  title,
  ...props
}) => <AnimatedGradientTypographyRoot {...props}>{title}</AnimatedGradientTypographyRoot>;

export default AnimatedGradientTypography;
