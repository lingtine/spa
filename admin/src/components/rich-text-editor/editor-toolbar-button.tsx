import { Icon } from '@iconify/react';
import { IconButton, Tooltip } from '@mui/material';
import type { ReactNode } from 'react';
import { memo } from 'react';

interface EditorToolbarButtonProps {
  title: string;
  icon: string;
  isActive?: boolean;
  disabled?: boolean;
  onClick: (e: React.MouseEvent) => void;
  children?: ReactNode;
}

const EditorToolbarButton = ({
  title,
  icon,
  isActive = false,
  disabled = false,
  onClick,
  children,
}: EditorToolbarButtonProps) => {
  // Use onMouseDown instead of onClick for better editor interaction
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onClick(e);
  };

  return (
    <Tooltip title={title}>
      <span>
        <IconButton
          size="small"
          onMouseDown={handleMouseDown}
          className={isActive ? 'toolbar-button-active' : ''}
          disabled={disabled}
        >
          {icon ? <Icon icon={icon} width={20} /> : children}
        </IconButton>
      </span>
    </Tooltip>
  );
};

export default memo(EditorToolbarButton);
