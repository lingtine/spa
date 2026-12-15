/**
 * Enhanced click handler utility to prevent double-click issues
 *
 * This utility creates a wrapper around click handlers that:
 * 1. Prevents event propagation
 * 2. Uses setTimeout to break out of React's event handling cycle
 * 3. Can be used with any button or clickable element
 *
 * @param callback The original click handler function
 * @returns A new function that wraps the original handler with enhanced behavior
 */
export const createEnhancedClickHandler =
  (callback: (...args: any[]) => void): ((e: React.MouseEvent<HTMLElement>) => void) =>
  (e: React.MouseEvent<HTMLElement>) => {
    // Prevent default browser behavior
    e.preventDefault();

    // Stop event propagation
    e.stopPropagation();

    // Use setTimeout to break out of React's event handling cycle
    // This helps ensure the click is processed immediately and independently
    setTimeout(() => {
      callback();
    }, 0);
  };

/**
 * Button props to enhance button clickability
 */
export const enhancedButtonProps = {
  disableFocusRipple: false,
  disableRipple: false,
  disableTouchRipple: false,
};

/**
 * Style props for enhanced buttons
 */
export const enhancedButtonSx = {
  cursor: 'pointer',
};
