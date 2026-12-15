import { Box } from '@mui/material';
import { EditorContent } from '@tiptap/react';
import { memo, useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ColorMenu,
  EditorToolbar,
  FontFamilyMenu,
  FontSizeMenu,
  LinkEditor,
  TableDialog,
  TableMenu,
} from './components';
import { useEditorState, useToolbarState } from './hooks';
import './tiptap-editor.css';
import { exportHtmlContent } from './utils/html-export';

// Define common colors with type safety
interface ColorOption {
  label: string;
  value: string;
}

const COLORS: ColorOption[] = [
  { label: 'Black', value: '#000000' },
  { label: 'Gray', value: '#666666' },
  { label: 'Red', value: '#ff0000' },
  { label: 'Blue', value: '#0000ff' },
  { label: 'Green', value: '#00ff00' },
  { label: 'Purple', value: '#800080' },
  { label: 'Orange', value: '#ffa500' },
  { label: 'Yellow', value: '#ffff00' },
];

const FONT_FAMILIES = [
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Courier New', value: 'Courier New, monospace' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Times New Roman', value: 'Times New Roman, serif' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
];

const FONT_SIZES = [
  { label: 'Small', value: '12px' },
  { label: 'Normal', value: '16px' },
  { label: 'Medium', value: '20px' },
  { label: 'Large', value: '24px' },
  { label: 'Extra Large', value: '32px' },
];

export interface TipTapEditorProps {
  content?: string;
  contentJson?: any;
  onChange?: (html: string, json?: any) => void;
  placeholder?: string;
  readOnly?: boolean;
  height?: number;
}

const TipTapEditor = memo(
  ({
    content = '',
    contentJson,
    onChange,
    placeholder,
    readOnly = false,
    height = 400,
  }: TipTapEditorProps) => {
    const { t } = useTranslation('global');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const editorContainerRef = useRef<HTMLDivElement>(null);

    // Use custom hooks to manage state and callbacks
    const {
      editor,
      setColor,
      setBackgroundColor,
      setFontFamily,
      setFontSize,
      setLink,
      addImage,
      addTable,
      handleTableOperation,
      saveContent,
    } = useEditorState({
      content,
      contentJson,
      placeholder:
        placeholder || t('richTextEditor.placeholder', { defaultValue: 'Write something...' }),
      readOnly,
      // Use a custom onChange handler with processing
      onChange: (html, json) => {
        if (onChange) {
          // Instead of directly sending raw HTML, process it first
          const optimizedHtml = exportHtmlContent(html);
          onChange(optimizedHtml, json);
        }
      },
    });

    const {
      isToolbarFixed,
      toolbarWidth,
      tableAnchorEl,
      colorAnchorEl,
      bgColorAnchorEl,
      fontFamilyAnchorEl,
      fontSizeAnchorEl,
      linkAnchorEl,
      isTableDialogOpen,
      openTableMenu,
      openColorMenu,
      openBgColorMenu,
      openFontFamilyMenu,
      openFontSizeMenu,
      openLinkMenu,
      openTableDialog,
      closeTableMenu,
      closeColorMenu,
      closeBgColorMenu,
      closeFontFamilyMenu,
      closeFontSizeMenu,
      closeLinkMenu,
      closeTableDialog,
    } = useToolbarState(editorContainerRef as React.RefObject<HTMLDivElement>, readOnly);

    // Handle image upload
    const handleImageClick = useCallback(() => {
      fileInputRef.current?.click();
    }, []);

    const handleFileChange = useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
          addImage(file);
        }
        // Reset input value to allow uploading the same file again
        event.target.value = '';
      },
      [addImage]
    );

    // Add a specific save method that can be called externally
    const handleSave = useCallback(() => {
      if (!editor || !onChange) return;

      const editorContent = saveContent();
      if (editorContent) {
        onChange(editorContent.processedHtml, editorContent.json);
      }
    }, [editor, onChange, saveContent]);

    // Expose save method to parent component
    useEffect(() => {
      if (typeof window !== 'undefined') {
        // @ts-expect-error - Adding a property to window for external access
        window.tiptapSave = handleSave;
      }

      return () => {
        if (typeof window !== 'undefined') {
          // @ts-expect-error - Cleanup
          delete window.tiptapSave;
        }
      };
    }, [handleSave]);

    if (!editor) {
      return null;
    }

    return (
      <Box
        ref={editorContainerRef}
        sx={{
          position: 'relative',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1,
        }}
      >
        {!readOnly && (
          <EditorToolbar
            editor={editor}
            isFixed={isToolbarFixed}
            toolbarWidth={toolbarWidth}
            fileInputRef={fileInputRef as React.RefObject<HTMLInputElement>}
            onColorMenuOpen={openColorMenu}
            onBgColorMenuOpen={openBgColorMenu}
            onFontFamilyMenuOpen={openFontFamilyMenu}
            onFontSizeMenuOpen={openFontSizeMenu}
            onLinkMenuOpen={openLinkMenu}
            onTableMenuOpen={openTableMenu}
            onImageClick={handleImageClick}
            onTableDialogOpen={openTableDialog}
          />
        )}

        <Box
          sx={{
            height,
            overflowY: 'auto',
            p: 1,
            pt: 1, // Remove the conditional padding since we're using sticky positioning now
          }}
        >
          <EditorContent editor={editor} />
        </Box>

        {/* Dialogs and Menus */}
        <TableDialog open={isTableDialogOpen} onClose={closeTableDialog} onConfirm={addTable} />

        <TableMenu
          anchorEl={tableAnchorEl}
          open={Boolean(tableAnchorEl)}
          onClose={closeTableMenu}
          onOperation={handleTableOperation}
        />

        <ColorMenu
          anchorEl={colorAnchorEl}
          open={Boolean(colorAnchorEl)}
          onClose={closeColorMenu}
          onChange={setColor}
          title={t('richTextEditor.toolbar.textColor', { defaultValue: 'Text Color' })}
        />

        <ColorMenu
          anchorEl={bgColorAnchorEl}
          open={Boolean(bgColorAnchorEl)}
          onClose={closeBgColorMenu}
          onChange={setBackgroundColor}
          title={t('richTextEditor.toolbar.backgroundColor', {
            defaultValue: 'Background Color',
          })}
        />

        <FontFamilyMenu
          anchorEl={fontFamilyAnchorEl}
          open={Boolean(fontFamilyAnchorEl)}
          onClose={closeFontFamilyMenu}
          onChange={setFontFamily}
        />

        <FontSizeMenu
          anchorEl={fontSizeAnchorEl}
          open={Boolean(fontSizeAnchorEl)}
          onClose={closeFontSizeMenu}
          onChange={setFontSize}
        />

        <LinkEditor
          anchorEl={linkAnchorEl}
          open={Boolean(linkAnchorEl)}
          onClose={closeLinkMenu}
          onSubmit={setLink}
          initialUrl={editor.isActive('link') ? editor.getAttributes('link').href : ''}
        />

        <input
          type="file"
          ref={fileInputRef}
          style={{ display: 'none' }}
          accept="image/*"
          onChange={handleFileChange}
        />
      </Box>
    );
  }
);

export default TipTapEditor;
