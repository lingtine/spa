import React, { useEffect, useRef } from 'react';

interface RichTextDisplayProps {
  content: string;
  className?: string;
}

/**
 * Component to display rich text content saved from the editor
 * Uses the embedded styles in the content for consistent rendering
 */
const RichTextDisplay: React.FC<RichTextDisplayProps> = ({ content, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !content) return;

    // Directly set innerHTML to preserve the structure with embedded styles
    containerRef.current.innerHTML = content;

    // Add event handlers for interactive elements if needed
    const links = containerRef.current.querySelectorAll('a');
    links.forEach((link) => {
      // Open links in new tab by default for safety
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
    });
  }, [content]);

  return <div ref={containerRef} className={`rich-text-display ${className}`} />;
};

export default RichTextDisplay;
