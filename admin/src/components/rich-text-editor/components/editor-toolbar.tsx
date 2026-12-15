import { Box, Stack } from '@mui/material';
import type { Editor } from '@tiptap/react';
import { memo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import EditorToolbarButton from '../editor-toolbar-button';

interface EditorToolbarProps {
  editor: Editor;
  isFixed: boolean;
  toolbarWidth?: number;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onColorMenuOpen: (element: HTMLElement) => void;
  onBgColorMenuOpen: (element: HTMLElement) => void;
  onFontFamilyMenuOpen: (element: HTMLElement) => void;
  onFontSizeMenuOpen: (element: HTMLElement) => void;
  onLinkMenuOpen: (element: HTMLElement) => void;
  onTableMenuOpen: (element: HTMLElement) => void;
  onImageClick: (e: React.MouseEvent) => void;
  onTableDialogOpen: (e: React.MouseEvent) => void;
}

const EditorToolbar = ({
  editor,
  isFixed,
  toolbarWidth,
  fileInputRef,
  onColorMenuOpen,
  onBgColorMenuOpen,
  onFontFamilyMenuOpen,
  onFontSizeMenuOpen,
  onLinkMenuOpen,
  onTableMenuOpen,
  onImageClick,
  onTableDialogOpen,
}: EditorToolbarProps) => {
  const { t } = useTranslation('global');

  const toggleBold = useCallback(() => {
    editor.chain().focus().toggleBold().run();
  }, [editor]);

  const toggleItalic = useCallback(() => {
    editor.chain().focus().toggleItalic().run();
  }, [editor]);

  const toggleUnderline = useCallback(() => {
    editor.chain().focus().toggleUnderline().run();
  }, [editor]);

  const toggleAlign = useCallback(
    (align: 'left' | 'center' | 'right' | 'justify') => {
      editor.chain().focus().setTextAlign(align).run();
    },
    [editor]
  );

  const toggleHeading = useCallback(
    (level: 1 | 2 | 3) => {
      editor.chain().focus().toggleHeading({ level }).run();
    },
    [editor]
  );

  const toggleList = useCallback(
    (type: 'bullet' | 'ordered') => {
      if (type === 'bullet') {
        editor.chain().focus().toggleBulletList().run();
      } else {
        editor.chain().focus().toggleOrderedList().run();
      }
    },
    [editor]
  );

  const addHorizontalRule = useCallback(() => {
    editor.chain().focus().setHorizontalRule().run();
  }, [editor]);

  const clearFormatting = useCallback(() => {
    editor.chain().focus().clearNodes().unsetAllMarks().run();
  }, [editor]);

  return (
    <Box
      sx={{
        position: isFixed ? 'sticky' : 'relative',
        top: isFixed ? 0 : 'auto',
        zIndex: 99,
        width: '100%',
        backgroundColor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
        pb: 1,
        pt: 1,
        px: 1,
        transition: 'box-shadow 0.2s',
        boxShadow: isFixed ? '0 2px 4px rgba(0,0,0,0.1)' : 'none',
      }}
    >
      <Stack
        spacing={1}
        direction="row"
        sx={{
          flexWrap: 'wrap',
          gap: 0.5,
        }}
      >
        <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept="image/*" />

        {/* Font controls */}
        <Stack direction="row" spacing={0.5}>
          <EditorToolbarButton
            title={t('richTextEditor.toolbar.fontFamily', { defaultValue: 'Font Family' })}
            icon="material-symbols:font-download-outline"
            onClick={(e) => onFontFamilyMenuOpen(e.currentTarget as HTMLElement)}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.fontSize', { defaultValue: 'Font Size' })}
            icon="material-symbols:format-size"
            onClick={(e) => onFontSizeMenuOpen(e.currentTarget as HTMLElement)}
          />
        </Stack>

        <div className="toolbar-separator" />

        {/* Text Style Group */}
        <Stack direction="row" spacing={0.5}>
          <EditorToolbarButton
            title={t('richTextEditor.toolbar.bold', { defaultValue: 'Bold' })}
            icon="material-symbols:format-bold"
            isActive={editor.isActive('bold')}
            onClick={toggleBold}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.italic', { defaultValue: 'Italic' })}
            icon="material-symbols:format-italic"
            isActive={editor.isActive('italic')}
            onClick={toggleItalic}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.underline', { defaultValue: 'Underline' })}
            icon="material-symbols:format-underlined"
            isActive={editor.isActive('underline')}
            onClick={toggleUnderline}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.textColor', { defaultValue: 'Text Color' })}
            icon="material-symbols:format-color-text"
            onClick={(e) => onColorMenuOpen(e.currentTarget as HTMLElement)}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.backgroundColor', {
              defaultValue: 'Background Color',
            })}
            icon="material-symbols:format-color-fill"
            onClick={(e) => onBgColorMenuOpen(e.currentTarget as HTMLElement)}
          />
        </Stack>

        <div className="toolbar-separator" />

        {/* Heading Group */}
        <Stack direction="row" spacing={0.5}>
          <EditorToolbarButton
            title={t('richTextEditor.toolbar.heading1', { defaultValue: 'Heading 1' })}
            icon="material-symbols:format-h1"
            isActive={editor.isActive('heading', { level: 1 })}
            onClick={() => toggleHeading(1)}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.heading2', { defaultValue: 'Heading 2' })}
            icon="material-symbols:format-h2"
            isActive={editor.isActive('heading', { level: 2 })}
            onClick={() => toggleHeading(2)}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.heading3', { defaultValue: 'Heading 3' })}
            icon="material-symbols:format-h3"
            isActive={editor.isActive('heading', { level: 3 })}
            onClick={() => toggleHeading(3)}
          />
        </Stack>

        <div className="toolbar-separator" />

        {/* List Group */}
        <Stack direction="row" spacing={0.5}>
          <EditorToolbarButton
            title={t('richTextEditor.toolbar.bulletList', { defaultValue: 'Bullet List' })}
            icon="material-symbols:format-list-bulleted"
            isActive={editor.isActive('bulletList')}
            onClick={() => toggleList('bullet')}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.numberedList', { defaultValue: 'Numbered List' })}
            icon="material-symbols:format-list-numbered"
            isActive={editor.isActive('orderedList')}
            onClick={() => toggleList('ordered')}
          />
        </Stack>

        <div className="toolbar-separator" />

        {/* Alignment Group */}
        <Stack direction="row" spacing={0.5}>
          <EditorToolbarButton
            title={t('richTextEditor.toolbar.alignLeft', { defaultValue: 'Align Left' })}
            icon="material-symbols:format-align-left"
            isActive={editor.isActive({ textAlign: 'left' })}
            onClick={() => toggleAlign('left')}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.alignCenter', { defaultValue: 'Align Center' })}
            icon="material-symbols:format-align-center"
            isActive={editor.isActive({ textAlign: 'center' })}
            onClick={() => toggleAlign('center')}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.alignRight', { defaultValue: 'Align Right' })}
            icon="material-symbols:format-align-right"
            isActive={editor.isActive({ textAlign: 'right' })}
            onClick={() => toggleAlign('right')}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.alignJustify', { defaultValue: 'Justify' })}
            icon="material-symbols:format-align-justify"
            isActive={editor.isActive({ textAlign: 'justify' })}
            onClick={() => toggleAlign('justify')}
          />
        </Stack>

        <div className="toolbar-separator" />

        {/* Insert Group */}
        <Stack direction="row" spacing={0.5}>
          <EditorToolbarButton
            title={t('richTextEditor.toolbar.link', { defaultValue: 'Add Link' })}
            icon="material-symbols:link"
            isActive={editor.isActive('link')}
            onClick={(e) => onLinkMenuOpen(e.currentTarget as HTMLElement)}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.image', { defaultValue: 'Add Image' })}
            icon="material-symbols:image"
            onClick={onImageClick}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.table', { defaultValue: 'Add Table' })}
            icon="material-symbols:table"
            onClick={onTableDialogOpen}
          />

          <EditorToolbarButton
            title={t('richTextEditor.table.deleteTable', { defaultValue: 'Table Options' })}
            icon="material-symbols:table-properties"
            disabled={!editor.isActive('table')}
            onClick={(e) => onTableMenuOpen(e.currentTarget as HTMLElement)}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.horizontalRule', {
              defaultValue: 'Add Horizontal Line',
            })}
            icon="material-symbols:horizontal-rule"
            onClick={addHorizontalRule}
          />

          <EditorToolbarButton
            title={t('richTextEditor.toolbar.clearFormatting', {
              defaultValue: 'Clear Formatting',
            })}
            icon="material-symbols:format-clear"
            onClick={clearFormatting}
          />
        </Stack>
      </Stack>
    </Box>
  );
};

export default memo(EditorToolbar);
