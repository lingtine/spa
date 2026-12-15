import { Box } from '@mui/material';
import React, { useEffect, useRef } from 'react';

interface HtmlContentViewerProps {
  content: string;
  className?: string;
  sx?: any;
}

/**
 * Component for displaying HTML content with all styles preserved
 * This is designed to show content saved from the TipTap editor
 */
const HtmlContentViewer: React.FC<HtmlContentViewerProps> = ({
  content,
  className = '',
  sx = {},
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !content) return;

    // Insert the HTML content directly to preserve all styling
    containerRef.current.innerHTML = content;

    // Add security measures for links
    const links = containerRef.current.querySelectorAll('a');
    links.forEach((link) => {
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
    });

    // Fix image dimensions to ensure they match the sizes set in the editor
    const images = containerRef.current.querySelectorAll('img');
    images.forEach((img) => {
      // Make sure width and height attributes are honored
      const width = img.getAttribute('width');
      const height = img.getAttribute('height');
      const styleAttr = img.getAttribute('style') || '';

      // Apply explicit inline style with !important to override any container styles
      if (width) {
        img.style.width = width + 'px';
        img.style.maxWidth = width + 'px';
      }

      if (height && height !== 'auto') {
        img.style.height = height + 'px';
      }

      // Preserve original dimensions and prevent distortion
      img.style.objectFit = 'contain';

      // If the image is in a resizer container, ensure the container respects dimensions too
      const resizer = img.closest('.image-resizer');
      if (resizer instanceof HTMLElement) {
        if (width) {
          resizer.style.width = width + 'px';
          resizer.style.maxWidth = '100%';
          resizer.style.display = 'inline-block';
        }
      }
    });
  }, [content]);

  return (
    <Box
      ref={containerRef}
      className={`html-content-viewer ${className}`}
      sx={{
        '& table': {
          borderCollapse: 'collapse',
          width: '100%',
          margin: '1em 0',
        },
        '& th, & td': {
          border: '1px solid #ddd',
          padding: '8px',
          textAlign: 'left',
        },
        '& th': {
          backgroundColor: '#f1f3f5',
          fontWeight: 'bold',
        },
        '& img': {
          maxWidth: '100%',
        },
        '& .image-resizer': {
          display: 'inline-block',
          margin: '8px 0',
        },
        '& .image-resizer img': {
          display: 'block',
          width: 'auto',
          height: 'auto',
        },
        '& [style*="text-align: center"]': {
          textAlign: 'center',
        },
        '& [style*="text-align: right"]': {
          textAlign: 'right',
        },
        '& [style*="text-align: left"]': {
          textAlign: 'left',
        },
        ...sx,
      }}
    />
  );
};

export default HtmlContentViewer;
