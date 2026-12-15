import { Node } from '@tiptap/core';
import type { NodeView } from '@tiptap/pm/view';
import { NodeSelection, Plugin, PluginKey } from 'prosemirror-state';

interface ResizableImageOptions {
  inline: boolean;
  allowBase64: boolean;
  HTMLAttributes: Record<string, any>;
  resizeIcon?: string;
  debug: boolean;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    resizableImage: {
      setResizableImage: (options: {
        src: string;
        alt?: string;
        title?: string;
        width?: string;
        height?: string;
      }) => ReturnType;
    };
  }
}

// Enhanced ImageResizeManager class to handle all resize operations
class ImageResizeManager {
  private image: HTMLImageElement;
  private wrapper: HTMLElement;
  private handles: HTMLElement[];
  private aspectRatio: number = 1;
  private minWidth: number = 50;
  private maxWidth: number = 1000;
  private minHeight: number = 50;
  private maxHeight: number = 1000;
  private initialWidth: number = 0;
  private initialHeight: number = 0;
  private resizing: boolean = false;
  private currentHandle: HTMLElement | null = null;
  private startX: number = 0;
  private startY: number = 0;
  private rafId: number | null = null;
  private debug: boolean;
  private finalWidth: number = 0;
  private finalHeight: number | 'auto' = 'auto';
  private onResizeStart: () => void;
  private onResizeEnd: (width: number, height: number | 'auto') => void;
  private dimensionsMutationObserver: MutationObserver | null = null;
  private debouncedUpdateResize: (clientX: number, clientY: number) => void;

  constructor(
    image: HTMLImageElement,
    wrapper: HTMLElement,
    handles: HTMLElement[],
    debug: boolean = false,
    onResizeStart: () => void = () => {},
    onResizeEnd: (width: number, height: number | 'auto') => void = () => {}
  ) {
    this.image = image;
    this.wrapper = wrapper;
    this.handles = handles;
    this.debug = debug;
    this.onResizeStart = onResizeStart;
    this.onResizeEnd = onResizeEnd;

    // Create throttled version of updateResize with requestAnimationFrame for smoother performance
    this.debouncedUpdateResize = this.throttle(this.updateResize.bind(this), 16); // ~60fps

    // Initialize dimensions and aspect ratio
    this.updateInitialDimensions();
    this.setupHandles();
    this.setupMutationObserver();
  }

  // Replace debounce with throttle for smoother resizing
  private throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...funcArgs: Parameters<T>) => void {
    let lastCall = 0;
    let rafId: number | null = null;

    return (...args: Parameters<T>) => {
      const now = Date.now();

      if (now - lastCall >= limit) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
        }

        rafId = requestAnimationFrame(() => {
          func.apply(this, args);
          lastCall = now;
          rafId = null;
        });
      }
    };
  }

  private setupMutationObserver(): void {
    // Create mutation observer to track direct attribute changes
    this.dimensionsMutationObserver = new MutationObserver((mutations) => {
      let dimensionsChanged = false;

      mutations.forEach((mutation) => {
        if (
          mutation.type === 'attributes' &&
          (mutation.attributeName === 'width' ||
            mutation.attributeName === 'height' ||
            mutation.attributeName === 'style')
        ) {
          dimensionsChanged = true;
        }
      });

      if (dimensionsChanged && !this.resizing) {
        this.updateInitialDimensions();
      }
    });

    // Start observing the image element
    this.dimensionsMutationObserver.observe(this.image, {
      attributes: true,
      attributeFilter: ['width', 'height', 'style'],
    });
  }

  private updateInitialDimensions(): void {
    // First try to get dimensions from style attribute directly
    const styleAttr = this.image.getAttribute('style');
    let width, height;

    if (styleAttr) {
      const widthMatch = styleAttr.match(/width:\s*([^;]+)/);
      if (widthMatch && widthMatch[1]) {
        width = widthMatch[1].trim();
      }

      const heightMatch = styleAttr.match(/height:\s*([^;]+)/);
      if (heightMatch && heightMatch[1]) {
        height = heightMatch[1].trim();
      }
    }

    // Fallback to other methods
    width = width || this.image.style.width || this.image.getAttribute('width');
    height = height || this.image.style.height || this.image.getAttribute('height');

    // Convert to numbers, handling 'px' suffix
    this.initialWidth = width
      ? parseInt(width.toString().replace(/px$/, ''), 10)
      : this.image.naturalWidth || 300;

    // Only set numeric height if it's not 'auto'
    if (height && height !== 'auto') {
      this.initialHeight =
        parseInt(height.toString().replace(/px$/, ''), 10) ||
        this.image.naturalHeight ||
        this.initialWidth;
    } else {
      this.initialHeight = this.image.naturalHeight || this.initialWidth;
    }

    // Ensure we have valid dimensions
    if (this.initialWidth < this.minWidth) this.initialWidth = 300;
    if (this.initialHeight < this.minHeight && height !== 'auto') {
      this.initialHeight = this.initialWidth;
    }

    // Calculate aspect ratio from natural dimensions if available
    const naturalWidth =
      parseInt(this.image.dataset.naturalWidth || '0', 10) || this.image.naturalWidth;
    const naturalHeight =
      parseInt(this.image.dataset.naturalHeight || '0', 10) || this.image.naturalHeight;

    if (naturalWidth && naturalHeight) {
      this.aspectRatio = naturalWidth / naturalHeight;
    } else if (this.initialHeight > 0) {
      this.aspectRatio = this.initialWidth / this.initialHeight;
    }
  }

  private setupHandles(): void {
    this.handles.forEach((handle) => {
      handle.addEventListener('mousedown', this.handleMouseDown);
      handle.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    });
  }

  /**
   * Cleanup function to remove listeners - must be called when component is destroyed
   */
  public destroy(): void {
    this.handles.forEach((handle) => {
      handle.removeEventListener('mousedown', this.handleMouseDown);
      handle.removeEventListener('touchstart', this.handleTouchStart);
    });

    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);
    document.removeEventListener('touchmove', this.handleTouchMove);
    document.removeEventListener('touchend', this.handleTouchEnd);

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    // Clean up mutation observer
    if (this.dimensionsMutationObserver) {
      this.dimensionsMutationObserver.disconnect();
      this.dimensionsMutationObserver = null;
    }
  }

  private handleMouseDown = (e: MouseEvent): void => {
    e.preventDefault();
    e.stopPropagation();

    this.startResize(e.target as HTMLElement, e.clientX, e.clientY);

    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('mouseup', this.handleMouseUp);
  };

  private handleTouchStart = (e: TouchEvent): void => {
    if (e.touches.length !== 1) return;

    // Only prevent default for resize handles to avoid interfering with scrolling
    const handle = e.target as HTMLElement;
    if (handle.classList.contains('resize-handle')) {
      e.preventDefault();
    }

    const touch = e.touches[0];
    this.startResize(e.target as HTMLElement, touch.clientX, touch.clientY);

    // Use passive:false only for move events
    document.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    document.addEventListener('touchend', this.handleTouchEnd);
    document.addEventListener('touchcancel', this.handleTouchEnd);
  };

  private startResize(handle: HTMLElement, clientX: number, clientY: number): void {
    // Update initial dimensions before starting resize
    this.updateInitialDimensions();

    this.resizing = true;
    this.currentHandle = handle;
    this.startX = clientX;
    this.startY = clientY;

    // Add resizing class to wrapper to disable transitions
    this.wrapper.classList.add('resizing');

    // Notify start of resize
    this.onResizeStart();
  }

  private handleMouseMove = (e: MouseEvent): void => {
    e.preventDefault();
    this.debouncedUpdateResize(e.clientX, e.clientY);
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (e.touches.length !== 1) return;
    e.preventDefault();
    const touch = e.touches[0];
    this.debouncedUpdateResize(touch.clientX, touch.clientY);
  };

  private updateResize(clientX: number, clientY: number): void {
    if (!this.resizing || !this.currentHandle) return;

    // Calculate the delta movements
    const deltaX = clientX - this.startX;
    const deltaY = clientY - this.startY;

    // Use transform for smoother visual feedback during resize
    const useTransform = true;

    // Create smoother resize experience with transform during active resize
    if (useTransform) {
      let newWidth, newHeight;
      const handleType = this.currentHandle.dataset.handle;

      switch (handleType) {
        case 'se':
          newWidth = this.initialWidth + deltaX;
          newHeight = this.initialHeight + deltaY;
          break;
        case 'sw':
          newWidth = this.initialWidth - deltaX;
          newHeight = this.initialHeight + deltaY;
          break;
        case 'ne':
          newWidth = this.initialWidth + deltaX;
          newHeight = this.initialHeight - deltaY;
          break;
        case 'nw':
          newWidth = this.initialWidth - deltaX;
          newHeight = this.initialHeight - deltaY;
          break;
        case 'n':
          newWidth = this.initialWidth;
          newHeight = this.initialHeight - deltaY;
          break;
        case 's':
          newWidth = this.initialWidth;
          newHeight = this.initialHeight + deltaY;
          break;
        case 'e':
          newWidth = this.initialWidth + deltaX;
          newHeight = this.initialHeight;
          break;
        case 'w':
          newWidth = this.initialWidth - deltaX;
          newHeight = this.initialHeight;
          break;
        default:
          newWidth = this.initialWidth;
          newHeight = this.initialHeight;
      }

      // Apply size constraints
      const { width, height } = this.calculateConstrainedDimensions(newWidth, newHeight);

      // Store the final dimensions for when resizing ends
      this.finalWidth = width;
      this.finalHeight = height;

      // Apply as transform during resize for better performance
      this.image.style.width = `${width}px`;
      if (height !== 'auto') {
        this.image.style.height = `${height}px`;
      }

      // Update handle positions
      this.updateHandlePositions();
    } else {
      // Fallback to original resize behavior
      // ... existing resize logic ...
    }
  }

  private updateHandlePositions(): void {
    // Update the position of resize handles to match the new image size
    const rect = this.image.getBoundingClientRect();

    this.handles.forEach((handle) => {
      const handleType = handle.dataset.handle;
      if (!handleType) return;

      switch (handleType) {
        case 'se':
          handle.style.top = `${rect.height - 5}px`;
          handle.style.left = `${rect.width - 5}px`;
          break;
        case 'sw':
          handle.style.top = `${rect.height - 5}px`;
          handle.style.left = '-5px';
          break;
        case 'ne':
          handle.style.top = '-5px';
          handle.style.left = `${rect.width - 5}px`;
          break;
        case 'nw':
          handle.style.top = '-5px';
          handle.style.left = '-5px';
          break;
        case 'n':
          handle.style.top = '-5px';
          handle.style.left = `${rect.width / 2 - 5}px`;
          break;
        case 's':
          handle.style.top = `${rect.height - 5}px`;
          handle.style.left = `${rect.width / 2 - 5}px`;
          break;
        case 'e':
          handle.style.top = `${rect.height / 2 - 5}px`;
          handle.style.left = `${rect.width - 5}px`;
          break;
        case 'w':
          handle.style.top = `${rect.height / 2 - 5}px`;
          handle.style.left = '-5px';
          break;
        default:
          // For any other handle types or future additions

          break;
      }
    });
  }

  private handleMouseUp = (): void => {
    this.finishResize();
  };

  private handleTouchEnd = (): void => {
    this.finishResize();
  };

  private finishResize(): void {
    if (!this.resizing) return;

    // Remove resizing class
    this.wrapper.classList.remove('resizing');

    // Clear any ongoing animation frame
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    // Apply final dimensions
    if (this.finalWidth) {
      // Use requestAnimationFrame for smoother transition
      requestAnimationFrame(() => {
        // Remove transitions temporarily to prevent visual jumps
        this.image.style.transition = 'none';

        // Apply explicit dimensions directly without transforms
        const widthPx = `${this.finalWidth}px`;
        this.image.style.width = widthPx;
        this.image.setAttribute('width', this.finalWidth.toString());

        if (typeof this.finalHeight === 'number') {
          const heightPx = `${this.finalHeight}px`;
          this.image.style.height = heightPx;
          this.image.setAttribute('height', this.finalHeight.toString());
        } else {
          this.image.style.height = 'auto';
          this.image.removeAttribute('height');
        }

        // Force reflow before restoring transitions
        void this.image.offsetWidth;

        // Restore transitions after a short delay
        setTimeout(() => {
          this.image.style.transition = '';
        }, 50);

        // Update initial dimensions to match the final state
        this.initialWidth = this.finalWidth;
        if (typeof this.finalHeight === 'number') {
          this.initialHeight = this.finalHeight;
        }

        // Notify resize completion with final dimensions
        this.onResizeEnd(this.finalWidth, this.finalHeight);
      });
    }

    // Reset resize state
    this.resizing = false;
    this.currentHandle = null;

    // Remove event listeners
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);
    document.removeEventListener('touchmove', this.handleTouchMove);
    document.removeEventListener('touchend', this.handleTouchEnd);
  }

  /**
   * Calculate dimensions with constraints while maintaining aspect ratio
   */
  private calculateConstrainedDimensions(
    width: number,
    height: number | 'auto'
  ): { width: number; height: number | 'auto' } {
    // Determine if we should use auto height
    const isAutoHeight = height === 'auto';
    let calculatedHeight: number | 'auto' = isAutoHeight ? 'auto' : (height as number);

    // Apply width constraints
    width = Math.min(Math.max(width, this.minWidth), this.maxWidth);

    // If not auto height, calculate while maintaining aspect ratio
    if (!isAutoHeight && typeof calculatedHeight === 'number') {
      // Apply height constraints
      calculatedHeight = Math.min(Math.max(calculatedHeight, this.minHeight), this.maxHeight);

      // Option 1: Preserve the aspect ratio based on current dimension changes
      // Calculate what the dimensions would be if we preserved aspect ratio
      const aspectPreservedWidth = calculatedHeight * this.aspectRatio;
      const aspectPreservedHeight = width / this.aspectRatio;

      // Determine if width or height is the primary constraint
      if (aspectPreservedWidth <= this.maxWidth && aspectPreservedWidth >= this.minWidth) {
        // Height is the primary constraint, adjust width to match
        width = aspectPreservedWidth;
      } else {
        // Width is the primary constraint, adjust height to match
        calculatedHeight = aspectPreservedHeight;
      }

      // Final check on constraints
      width = Math.min(Math.max(width, this.minWidth), this.maxWidth);
      if (typeof calculatedHeight === 'number') {
        calculatedHeight = Math.min(Math.max(calculatedHeight, this.minHeight), this.maxHeight);
      }
    }

    return {
      width: Math.round(width),
      height: calculatedHeight === 'auto' ? 'auto' : Math.round(calculatedHeight),
    };
  }

  /**
   * Public method to update image source
   */
  public updateImageSource(src: string): void {
    // Preload the image to ensure we have correct dimensions
    const newImg = new Image();
    newImg.onload = () => {
      if (newImg.height > 0) {
        // Store the natural aspect ratio from the original image
        this.aspectRatio = newImg.width / newImg.height;

        // Store natural dimensions for reference (don't modify read-only properties)
        this.image.dataset.naturalWidth = newImg.width.toString();
        this.image.dataset.naturalHeight = newImg.height.toString();
      }
    };
    newImg.src = src;
    this.image.src = src;
  }
}

export const ResizableImage = Node.create<ResizableImageOptions>({
  name: 'resizableImage',

  group: 'block',

  inline: false,

  draggable: true,

  selectable: true,

  atom: true,

  addOptions() {
    return {
      inline: false,
      allowBase64: false,
      HTMLAttributes: {},
      resizeIcon: '⊙', // Default resize icon
      debug: true, // Enable debug mode to help troubleshoot issues
    };
  },

  addAttributes() {
    return {
      src: {
        default: null,
      },
      alt: {
        default: null,
      },
      title: {
        default: null,
      },
      width: {
        default: '300px',
        parseHTML: (element: HTMLElement) => {
          // Parse width from style first, then from attribute
          const styleWidth = element.style.width;
          const attrWidth = element.getAttribute('width');

          // Return the first valid value, with px suffix if needed
          if (styleWidth && styleWidth.trim() !== '') {
            return styleWidth.endsWith('px') ? styleWidth : `${styleWidth}px`;
          }
          if (attrWidth && attrWidth.trim() !== '') {
            return attrWidth.endsWith('px') ? attrWidth : `${attrWidth}px`;
          }

          return '300px';
        },
        renderHTML: (attributes: Record<string, any>) => {
          // Ensure width has px suffix if it's a number
          let width = attributes.width;
          if (width && !isNaN(width) && !width.toString().endsWith('px')) {
            width = `${width}px`;
          }

          return {
            width,
            style: `width: ${width};`,
          };
        },
      },
      height: {
        default: 'auto',
        parseHTML: (element: HTMLElement) => {
          // Parse height from style first, then from attribute
          const styleHeight = element.style.height;
          const attrHeight = element.getAttribute('height');

          // Return the first valid value, handling 'auto' case
          if (styleHeight && styleHeight.trim() !== '') {
            return styleHeight;
          }
          if (attrHeight && attrHeight.trim() !== '') {
            return attrHeight.endsWith('px') ? attrHeight : `${attrHeight}px`;
          }

          return 'auto';
        },
        renderHTML: (attributes: Record<string, any>) => {
          // Handle 'auto' case and ensure px suffix for numeric values
          let height = attributes.height;
          if (height && height !== 'auto' && !isNaN(height) && !height.toString().endsWith('px')) {
            height = `${height}px`;
          }

          return {
            height: height === 'auto' ? undefined : height,
            style: `height: ${height};`,
          };
        },
      },
    };
  },

  // Define CSS styles for the resize handles
  addGlobalAttributes() {
    return [
      {
        types: ['resizableImage'],
        attributes: {
          style: {
            default: null,
          },
        },
      },
    ];
  },

  // Create and inject CSS for resize handles with improved performance properties
  onBeforeCreate() {
    // Dynamically inject CSS for resize handles if not already present
    if (!document.getElementById('resizable-image-css')) {
      const style = document.createElement('style');
      style.id = 'resizable-image-css';
      style.textContent = `
        .image-resizer {
          position: relative;
          display: inline-block;
          margin: 8px 0;
          border: 2px solid transparent;
          border-radius: 4px;
          transition: border-color 0.3s ease;
          will-change: transform;
          contain: layout; /* Optimize layout calculations */
          transform: translateZ(0); /* Force GPU acceleration */
          box-sizing: border-box;
        }
        
        .image-resizer.ProseMirror-selectednode {
          border-color: #0096fd;
          box-shadow: 0 0 0 3px rgba(0, 150, 253, 0.2);
        }
        
        .image-resizer img.resizable-image {
          display: block;
          max-width: 100%;
          will-change: transform, width, height;
          transform-origin: top left;
          transform: translate3d(0,0,0) scale(1); /* Force GPU acceleration */
          transition: transform 0.05s cubic-bezier(0.4, 0, 0.2, 1); /* Smoother easing */
          backface-visibility: hidden; /* Additional GPU hint */
          -webkit-font-smoothing: antialiased; /* Better text rendering */
          box-sizing: border-box;
        }
        
        .image-resizer.resizing img.resizable-image {
          transition: none;
        }
        
        .resize-handle {
          position: absolute;
          width: 12px !important;
          height: 12px !important;
          background-color: white !important;
          border: 1.5px solid #0096fd !important;
          border-radius: 50% !important;
          z-index: 100;
          opacity: 0;
          transition: opacity 0.3s ease;
          touch-action: none;
          will-change: opacity;
          box-sizing: border-box !important;
          box-shadow: 0 0 3px rgba(0, 0, 0, 0.2) !important;
        }
        
        @media (max-width: 768px) {
          .resize-handle {
            width: 24px !important;
            height: 24px !important;
          }
        }
        
        .image-resizer:hover .resize-handle,
        .image-resizer.ProseMirror-selectednode .resize-handle {
          opacity: 1;
        }
        
        /* Corner handles */
        .resize-handle.top-left {
          top: -6px;
          left: -6px;
          cursor: nw-resize !important;
        }
        
        .resize-handle.top-right {
          top: -6px;
          right: -6px;
          cursor: ne-resize !important;
        }
        
        .resize-handle.bottom-left {
          bottom: -6px;
          left: -6px;
          cursor: sw-resize !important;
        }
        
        .resize-handle.bottom-right {
          bottom: -6px;
          right: -6px;
          cursor: se-resize !important;
        }
        
        /* Edge handles */
        .resize-handle.top {
          top: -6px;
          left: 50%;
          transform: translateX(-50%);
          cursor: n-resize !important;
        }
        
        .resize-handle.bottom {
          bottom: -6px;
          left: 50%;
          transform: translateX(-50%);
          cursor: s-resize !important;
        }
        
        .resize-handle.left {
          left: -6px;
          top: 50%;
          transform: translateY(-50%);
          cursor: w-resize !important;
        }
        
        .resize-handle.right {
          right: -6px;
          top: 50%;
          transform: translateY(-50%);
          cursor: e-resize !important;
        }
        
        @media (max-width: 768px) {
          .resize-handle.top-left {
            top: -12px;
            left: -12px;
          }
          
          .resize-handle.top-right {
            top: -12px;
            right: -12px;
          }
          
          .resize-handle.bottom-left {
            bottom: -12px;
            left: -12px;
          }
          
          .resize-handle.bottom-right {
            bottom: -12px;
            right: -12px;
          }
          
          .resize-handle.top {
            top: -12px;
          }
          
          .resize-handle.bottom {
            bottom: -12px;
          }
          
          .resize-handle.left {
            left: -12px;
          }
          
          .resize-handle.right {
            right: -12px;
          }
        }
      `;
      document.head.appendChild(style);
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div.image-resizer',
        getAttrs: (node) => {
          // Ensure we're working with an HTMLElement
          const element = node as HTMLElement;

          // Find the image inside the resizer
          const img = element.querySelector('img.resizable-image') || element.querySelector('img');
          if (!img) return false;

          // Cast to HTMLElement for accessing style
          const imgElement = img as HTMLImageElement;

          // Extract dimensions from both img attributes and styles
          let width, height;

          // Try to get width and height from style attribute first
          const styleAttr = imgElement.getAttribute('style');
          if (styleAttr) {
            const widthMatch = styleAttr.match(/width:\s*([^;]+)/);
            if (widthMatch && widthMatch[1]) {
              width = widthMatch[1].trim();
            }

            const heightMatch = styleAttr.match(/height:\s*([^;]+)/);
            if (heightMatch && heightMatch[1]) {
              height = heightMatch[1].trim();
            }
          }

          // Fallback to direct properties and attributes
          width = width || imgElement.style.width || imgElement.getAttribute('width') || '300px';
          height = height || imgElement.style.height || imgElement.getAttribute('height') || 'auto';

          return {
            src: imgElement.getAttribute('src'),
            alt: imgElement.getAttribute('alt') || '',
            title: imgElement.getAttribute('title') || '',
            width,
            height,
          };
        },
        priority: 100, // Higher priority to match first
      },
      {
        tag: 'div[class=image-resizer] img',
        getAttrs: (node) => {
          // Cast to HTMLElement for accessing style
          const element = node as HTMLImageElement;

          // Extract dimensions from both attributes and styles
          let width, height;

          // Try to get width and height from style attribute first
          const styleAttr = element.getAttribute('style');
          if (styleAttr) {
            const widthMatch = styleAttr.match(/width:\s*([^;]+)/);
            if (widthMatch && widthMatch[1]) {
              width = widthMatch[1].trim();
            }

            const heightMatch = styleAttr.match(/height:\s*([^;]+)/);
            if (heightMatch && heightMatch[1]) {
              height = heightMatch[1].trim();
            }
          }

          // Fallback to direct properties and attributes
          width = width || element.style.width || element.getAttribute('width') || '300px';
          height = height || element.style.height || element.getAttribute('height') || 'auto';

          return {
            src: element.getAttribute('src'),
            alt: element.getAttribute('alt') || '',
            title: element.getAttribute('title') || '',
            width,
            height,
          };
        },
      },
      {
        tag: 'img[src]',
        getAttrs: (node) => {
          // Cast to HTMLElement for accessing classList
          const element = node as HTMLImageElement;

          const isResizable = element.classList.contains('resizable-image');
          if (!isResizable) return false;

          // Extract dimensions from both attributes and styles
          let width, height;

          // Try to get width and height from style attribute first
          const styleAttr = element.getAttribute('style');
          if (styleAttr) {
            const widthMatch = styleAttr.match(/width:\s*([^;]+)/);
            if (widthMatch && widthMatch[1]) {
              width = widthMatch[1].trim();
            }

            const heightMatch = styleAttr.match(/height:\s*([^;]+)/);
            if (heightMatch && heightMatch[1]) {
              height = heightMatch[1].trim();
            }
          }

          // Fallback to direct properties and attributes
          width = width || element.style.width || element.getAttribute('width') || '300px';
          height = height || element.style.height || element.getAttribute('height') || 'auto';

          return {
            src: element.getAttribute('src'),
            alt: element.getAttribute('alt') || '',
            title: element.getAttribute('title') || '',
            width,
            height,
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    // Ensure width and height are properly included in the HTML output
    const imgAttributes: Record<string, any> = {
      ...HTMLAttributes,
      class: HTMLAttributes.class || 'resizable-image',
    };

    // Ensure style has consistent width/height formatting
    const styleArr: string[] = [];

    // Add width to style and as attribute
    if (HTMLAttributes.width) {
      const width = HTMLAttributes.width.endsWith('px')
        ? HTMLAttributes.width
        : `${HTMLAttributes.width}px`;

      styleArr.push(`width: ${width};`);
      imgAttributes.width = width.replace(/px$/, ''); // Store numeric value in attribute
    }

    // Add height to style and as attribute if not auto
    if (HTMLAttributes.height) {
      if (HTMLAttributes.height === 'auto') {
        styleArr.push('height: auto;');
        // Don't add height attribute for auto
      } else {
        const height = HTMLAttributes.height.endsWith('px')
          ? HTMLAttributes.height
          : `${HTMLAttributes.height}px`;

        styleArr.push(`height: ${height};`);
        imgAttributes.height = height.replace(/px$/, ''); // Store numeric value in attribute
      }
    }

    // Set the complete style string
    if (styleArr.length > 0) {
      imgAttributes.style = styleArr.join(' ');
    }

    return ['div', { class: 'image-resizer' }, ['img', imgAttributes]];
  },

  addNodeView() {
    return ({
      node,
      editor,
      getPos,
    }: {
      node: any;
      editor: any;
      getPos: (() => number) | boolean;
    }) => {
      // Create DOM structure
      const dom = document.createElement('div');
      dom.classList.add('image-resizer');

      const img = document.createElement('img');
      img.src = node.attrs.src;
      img.alt = node.attrs.alt || '';
      img.title = node.attrs.title || '';

      // Explicitly apply width and height from node attributes
      let width = node.attrs.width || '300px';
      let height = node.attrs.height || 'auto';

      // Ensure proper px suffix for numeric values
      if (width && !isNaN(width) && !width.toString().includes('px')) {
        width = `${width}px`;
      }

      if (height && height !== 'auto' && !isNaN(height) && !height.toString().includes('px')) {
        height = `${height}px`;
      }

      // Apply dimensions to style and attributes for better persistence
      img.style.width = width;

      // Set width attribute (without px for numeric attribute)
      const numericWidth = parseInt(width, 10);
      if (!isNaN(numericWidth)) {
        img.setAttribute('width', numericWidth.toString());
      } else {
        img.setAttribute('width', width);
      }

      // Handle height based on auto or specific value
      if (height === 'auto') {
        img.style.height = 'auto';
        img.removeAttribute('height');
      } else {
        img.style.height = height;

        // Set height attribute (without px for numeric attribute)
        const numericHeight = parseInt(height, 10);
        if (!isNaN(numericHeight)) {
          img.setAttribute('height', numericHeight.toString());
        } else {
          img.setAttribute('height', height);
        }
      }

      img.classList.add('resizable-image');

      // Create resize handles for all eight positions (corners and edges)
      const positions = [
        { className: 'top-left', dataHandle: 'nw' },
        { className: 'top-right', dataHandle: 'ne' },
        { className: 'bottom-left', dataHandle: 'sw' },
        { className: 'bottom-right', dataHandle: 'se' },
        { className: 'top', dataHandle: 'n' },
        { className: 'bottom', dataHandle: 's' },
        { className: 'left', dataHandle: 'w' },
        { className: 'right', dataHandle: 'e' },
      ];
      const handles: HTMLDivElement[] = [];

      // Create and append resize handles
      positions.forEach((position) => {
        const handle = document.createElement('div');
        handle.classList.add('resize-handle', position.className);
        handle.dataset.handle = position.dataHandle; // Add data-handle attribute matching the switch cases
        handles.push(handle);
        dom.appendChild(handle);
      });

      dom.appendChild(img);

      // Initialize a single resize manager to handle all resize operations
      const resizeManager = new ImageResizeManager(
        img,
        dom,
        handles,
        this.options.debug,
        // onResizeStart callback
        () => {},
        // onResizeEnd callback
        (finalWidth, finalHeight) => {
          // Update the node attributes in the editor when resize is complete
          if (editor.isEditable && typeof getPos === 'function') {
            // Format dimensions properly for storage in node attributes
            const widthAttr = `${finalWidth}px`;
            const heightAttr = typeof finalHeight === 'number' ? `${finalHeight}px` : 'auto';

            try {
              editor.view.dispatch(
                editor.view.state.tr.setNodeMarkup(getPos(), undefined, {
                  ...node.attrs,
                  width: widthAttr,
                  height: heightAttr,
                })
              );
            } catch (err) {
              console.error('Error updating node after resize:', err);
            }
          }
        }
      );

      // Enhanced click handler to ensure selection works properly
      const handleClick = (e: MouseEvent) => {
        if (editor.isEditable && typeof getPos === 'function') {
          try {
            editor.commands.setNodeSelection(getPos());
            dom.classList.add('ProseMirror-selectednode');

            // Show resize handles
            handles.forEach((handle) => {
              handle.style.opacity = '1';
            });

            e.stopPropagation();
            return true;
          } catch (error) {
            console.error('Error in image click handler', error);
          }
        }
        return false;
      };

      img.addEventListener('click', handleClick);
      dom.addEventListener('click', handleClick);

      // Make the resize handlers visible initially with a brief delay
      setTimeout(() => {
        if (typeof getPos === 'function') {
          try {
            editor.commands.setNodeSelection(getPos());

            // Show handles briefly
            handles.forEach((handle) => {
              handle.style.opacity = '1';
              setTimeout(() => {
                if (handle) handle.style.opacity = '';
              }, 1500);
            });
          } catch (error) {
            if (this.options.debug) {
              console.error('Error setting node selection', error);
            }
          }
        }
      }, 100);

      return {
        dom,
        contentDOM: null,
        update: (updatedNode: any) => {
          if (updatedNode.type.name !== 'resizableImage') return false;

          // Update attributes if node changes
          img.src = updatedNode.attrs.src;
          img.alt = updatedNode.attrs.alt || '';
          img.title = updatedNode.attrs.title || '';

          // Ensure width and height are applied correctly
          let updatedWidth = updatedNode.attrs.width || '300px';
          let updatedHeight = updatedNode.attrs.height || 'auto';

          // Ensure proper px suffix for numeric values
          if (updatedWidth && !isNaN(updatedWidth) && !updatedWidth.toString().includes('px')) {
            updatedWidth = `${updatedWidth}px`;
          }

          if (
            updatedHeight &&
            updatedHeight !== 'auto' &&
            !isNaN(updatedHeight) &&
            !updatedHeight.toString().includes('px')
          ) {
            updatedHeight = `${updatedHeight}px`;
          }

          // Apply dimensions to style and attributes
          img.style.width = updatedWidth;

          // Set width attribute (without px for numeric attribute)
          const updatedNumericWidth = parseInt(updatedWidth, 10);
          if (!isNaN(updatedNumericWidth)) {
            img.setAttribute('width', updatedNumericWidth.toString());
          } else {
            img.setAttribute('width', updatedWidth);
          }

          // Handle height based on auto or specific value
          if (updatedHeight === 'auto') {
            img.style.height = 'auto';
            img.removeAttribute('height');
          } else {
            img.style.height = updatedHeight;

            // Set height attribute (without px for numeric attribute)
            const updatedNumericHeight = parseInt(updatedHeight, 10);
            if (!isNaN(updatedNumericHeight)) {
              img.setAttribute('height', updatedNumericHeight.toString());
            } else {
              img.setAttribute('height', updatedHeight);
            }
          }

          // Update the image source in the resize manager
          resizeManager.updateImageSource(updatedNode.attrs.src);

          return true;
        },
        destroy: () => {
          // Clean up event listeners
          img.removeEventListener('click', handleClick);
          dom.removeEventListener('click', handleClick);

          // Clean up the resize manager
          resizeManager.destroy();
        },
      } as NodeView;
    };
  },

  addCommands() {
    return {
      setResizableImage:
        (options) =>
        ({ commands }) => {
          const attrs = {
            src: options.src,
            alt: options.alt || '',
            title: options.title || '',
            width: options.width || '300px',
            height: options.height || 'auto',
          };

          // Make sure width has px suffix if it's numeric
          if (
            attrs.width &&
            !isNaN(parseInt(attrs.width.toString(), 10)) &&
            !attrs.width.toString().endsWith('px')
          ) {
            attrs.width = `${attrs.width}px`;
          }

          // Make sure height has px suffix if it's numeric and not 'auto'
          if (
            attrs.height &&
            attrs.height !== 'auto' &&
            !isNaN(parseInt(attrs.height.toString(), 10)) &&
            !attrs.height.toString().endsWith('px')
          ) {
            attrs.height = `${attrs.height}px`;
          }

          return commands.insertContent({
            type: this.name,
            attrs,
          });
        },
    };
  },

  addProseMirrorPlugins() {
    const key = new PluginKey('resizableImage');

    // Debounce function for improved performance
    const debounce = <T extends (...args: any[]) => any>(
      fn: T,
      delay: number
    ): ((...funcArgs: Parameters<T>) => void) => {
      let timeoutId: ReturnType<typeof setTimeout> | null = null;
      return (...funcArgs: Parameters<T>) => {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
        timeoutId = setTimeout(() => {
          fn(...funcArgs);
          timeoutId = null;
        }, delay);
      };
    };

    return [
      new Plugin({
        key,
        props: {
          handleDOMEvents: {
            // Improved click handler for more reliable image selection
            click: (view, event) => {
              const { state } = view;
              const { doc } = state;

              const target = event.target as HTMLElement;

              // Check for image-related elements
              const isImageElement =
                target.nodeName === 'IMG' ||
                (target.classList && target.classList.contains('image-resizer')) ||
                (target.classList && target.classList.contains('resize-handle'));

              if (isImageElement) {
                // Find the image-resizer element
                let imageWrapper = target;

                // If clicked on the image or handle, find the wrapper
                if (
                  target.nodeName === 'IMG' ||
                  (target.classList && target.classList.contains('resize-handle'))
                ) {
                  imageWrapper = target.closest('.image-resizer') as HTMLElement;
                }

                if (!imageWrapper) return false;

                // Find position and create selection
                try {
                  // Find the position and create selection
                  const pos = view.posAtDOM(imageWrapper, 0);

                  if (pos !== null) {
                    const node = doc.nodeAt(pos);

                    if (
                      node &&
                      (node.type.name === 'resizableImage' || node.type.name === 'image')
                    ) {
                      // Create a NodeSelection
                      const nodeSelection = NodeSelection.create(state.doc, pos);
                      view.dispatch(state.tr.setSelection(nodeSelection));

                      // Mark the wrapper as selected for styling
                      imageWrapper.classList.add('ProseMirror-selectednode');

                      // Show resize handles
                      const handles = imageWrapper.querySelectorAll('.resize-handle');
                      handles.forEach((handle: Element) => {
                        (handle as HTMLElement).style.opacity = '1';
                      });

                      return true;
                    }
                  }
                } catch (error) {
                  console.error('Error in click handler', error);
                }
              }

              return false;
            },
          },
        },
      }),
    ];
  },
});

// Helper function to calculate constrained dimensions
export function calcImageDimensions(
  width: number,
  height: number | 'auto',
  minWidth: number,
  maxWidth: number,
  minHeight: number,
  maxHeight: number,
  aspectRatio: number
): { width: number; height: number | 'auto' } {
  // If height is 'auto', use aspectRatio for calculation
  const isAutoHeight = height === 'auto';

  // Enforce min/max width constraints
  width = Math.min(Math.max(width, minWidth), maxWidth);

  if (!isAutoHeight && typeof height === 'number') {
    // Calculate height based on width and aspect ratio
    let newHeight = width / aspectRatio;

    // Enforce min/max height constraints
    if (newHeight < minHeight) {
      newHeight = minHeight;
      width = newHeight * aspectRatio;
    } else if (newHeight > maxHeight) {
      newHeight = maxHeight;
      width = newHeight * aspectRatio;
    }

    // Final check on width constraints after potential height adjustments
    width = Math.min(Math.max(width, minWidth), maxWidth);

    return {
      width: Math.round(width),
      height: Math.round(newHeight),
    };
  }

  return {
    width: Math.round(width),
    height: 'auto',
  };
}
