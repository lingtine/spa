import { useCallback, useEffect, useState } from 'react';

export function useToolbarState(containerRef: React.RefObject<HTMLDivElement>, readOnly: boolean) {
  const [isToolbarFixed, setIsToolbarFixed] = useState(false);
  const [toolbarWidth, setToolbarWidth] = useState<number | undefined>(undefined);

  const [tableAnchorEl, setTableAnchorEl] = useState<HTMLElement | null>(null);
  const [colorAnchorEl, setColorAnchorEl] = useState<HTMLElement | null>(null);
  const [bgColorAnchorEl, setBgColorAnchorEl] = useState<HTMLElement | null>(null);
  const [fontFamilyAnchorEl, setFontFamilyAnchorEl] = useState<HTMLElement | null>(null);
  const [fontSizeAnchorEl, setFontSizeAnchorEl] = useState<HTMLElement | null>(null);
  const [linkAnchorEl, setLinkAnchorEl] = useState<HTMLElement | null>(null);
  const [isTableDialogOpen, setIsTableDialogOpen] = useState(false);

  // Update toolbar width when container width changes
  const updateToolbarWidth = useCallback(() => {
    const container = containerRef.current;
    if (container) {
      setToolbarWidth(container.offsetWidth);
    }
  }, [containerRef]);

  // Set up intersection observer to detect when toolbar should be fixed
  useEffect(() => {
    if (readOnly) return () => {}; // No toolbar in read-only mode, return empty cleanup function

    const container = containerRef.current;
    if (!container) return () => {}; // Return empty cleanup if no container

    // Initial width calculation
    updateToolbarWidth();

    const observer = new IntersectionObserver(
      ([entry]) => {
        // When the container top is not visible, fix the toolbar
        setIsToolbarFixed(!entry.isIntersecting);
      },
      { threshold: 0, rootMargin: '-1px 0px 0px 0px' }
    );

    // Observe the container
    observer.observe(container);

    // Add resize listener to update toolbar width when window size changes
    window.addEventListener('resize', updateToolbarWidth);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateToolbarWidth);
    };
  }, [readOnly, containerRef, updateToolbarWidth]);

  // Menu opener callbacks
  const openTableMenu = useCallback((element: HTMLElement) => {
    setTableAnchorEl(element);
  }, []);

  const openColorMenu = useCallback((element: HTMLElement) => {
    setColorAnchorEl(element);
  }, []);

  const openBgColorMenu = useCallback((element: HTMLElement) => {
    setBgColorAnchorEl(element);
  }, []);

  const openFontFamilyMenu = useCallback((element: HTMLElement) => {
    setFontFamilyAnchorEl(element);
  }, []);

  const openFontSizeMenu = useCallback((element: HTMLElement) => {
    setFontSizeAnchorEl(element);
  }, []);

  const openLinkMenu = useCallback((element: HTMLElement) => {
    setLinkAnchorEl(element);
  }, []);

  // Table dialog opener
  const openTableDialog = useCallback(() => {
    setIsTableDialogOpen(true);
  }, []);

  // Menu closer callbacks
  const closeTableMenu = useCallback(() => setTableAnchorEl(null), []);
  const closeColorMenu = useCallback(() => setColorAnchorEl(null), []);
  const closeBgColorMenu = useCallback(() => setBgColorAnchorEl(null), []);
  const closeFontFamilyMenu = useCallback(() => setFontFamilyAnchorEl(null), []);
  const closeFontSizeMenu = useCallback(() => setFontSizeAnchorEl(null), []);
  const closeLinkMenu = useCallback(() => setLinkAnchorEl(null), []);
  const closeTableDialog = useCallback(() => setIsTableDialogOpen(false), []);

  return {
    // State
    isToolbarFixed,
    toolbarWidth,
    tableAnchorEl,
    colorAnchorEl,
    bgColorAnchorEl,
    fontFamilyAnchorEl,
    fontSizeAnchorEl,
    linkAnchorEl,
    isTableDialogOpen,

    // Openers
    openTableMenu,
    openColorMenu,
    openBgColorMenu,
    openFontFamilyMenu,
    openFontSizeMenu,
    openLinkMenu,
    openTableDialog,

    // Closers
    closeTableMenu,
    closeColorMenu,
    closeBgColorMenu,
    closeFontFamilyMenu,
    closeFontSizeMenu,
    closeLinkMenu,
    closeTableDialog,
  };
}
