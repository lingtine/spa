import { Color } from '@tiptap/extension-color';
import Document from '@tiptap/extension-document';
import FontFamily from '@tiptap/extension-font-family';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Table from '@tiptap/extension-table';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TableRow from '@tiptap/extension-table-row';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import Underline from '@tiptap/extension-underline';
import type { EditorOptions, JSONContent } from '@tiptap/react';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FontSize } from '../extensions/font-size';
import { ResizableImage } from '../extensions/resizable-image';
import { exportHtmlContent } from '../utils/html-export';

// Import Extension từ Core
import { Extension } from '@tiptap/core';

// Tạo extension cho màu nền văn bản
const BackgroundColor = Extension.create({
  name: 'backgroundColor',

  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          backgroundColor: {
            default: null,
            parseHTML: (element) => element.style.backgroundColor || null,
            renderHTML: (attributes) => {
              if (!attributes.backgroundColor) {
                return {};
              }
              return {
                style: `background-color: ${attributes.backgroundColor}`,
              };
            },
          },
        },
      },
    ];
  },
});

interface UseEditorStateOptions {
  content?: string;
  contentJson?: JSONContent;
  placeholder?: string;
  readOnly?: boolean;
  onChange?: (html: string, json?: JSONContent) => void;
}

interface UseEditorStateReturn {
  editor: ReturnType<typeof useEditor>;
  editorContent: string;
  editorJson: JSONContent | undefined;
  setColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  setFontFamily: (fontFamily: string) => void;
  setFontSize: (fontSize: string) => void;
  setLink: (url: string) => void;
  addImage: (file: File) => void;
  addTable: (rows: number, cols: number) => void;
  handleTableOperation: (operation: string) => void;
  saveContent: () => { rawHtml: string; processedHtml: string; json: JSONContent } | null;
  updateContentPreservingCursor: (newContent: string | JSONContent) => void;
}

/**
 * Custom hook to manage the TipTap editor state and common operations
 */
export function useEditorState({
  content = '',
  contentJson,
  placeholder = 'Write something...',
  readOnly = false,
  onChange,
}: UseEditorStateOptions): UseEditorStateReturn {
  const [editorContent, setEditorContent] = useState<string>('');
  const [editorJson, setEditorJson] = useState<JSONContent | undefined>(undefined);
  const initialLoad = useRef(true);

  // Create and configure the editor instance
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        paragraph: {
          HTMLAttributes: {
            class: 'editor-paragraph',
          },
        },
      }),
      Document,
      TextStyle.configure({
        HTMLAttributes: {
          class: 'editor-text-style',
        },
      }),
      Color,
      BackgroundColor, // Add the background color extension
      FontSize,
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      FontFamily,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder,
      }),
      ResizableImage.configure({
        inline: false,
        allowBase64: true,
        HTMLAttributes: {
          class: 'resizable-image',
        },
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'rich-text-table',
        },
        cellMinWidth: 50,
        handleWidth: 5,
        lastColumnResizable: true,
        allowTableNodeSelection: true,
      }),
      TableRow,
      TableHeader.configure({
        HTMLAttributes: {
          class: 'rich-text-table-header',
        },
      }),
      TableCell.configure({
        HTMLAttributes: {
          class: 'rich-text-table-cell',
        },
      }),
    ],
    content: contentJson || content,
    editable: !readOnly,
    onUpdate: ({ editor: editorInstance }) => {
      const html = editorInstance.getHTML();
      const json = editorInstance.getJSON();

      setEditorContent(html);
      setEditorJson(json);

      if (onChange) {
        onChange(html, json);
      }
    },
  } as Partial<EditorOptions>);

  // Helper function for advanced cursor position management
  const updateContentPreservingCursor = useCallback(
    (newContent: string | JSONContent) => {
      if (!editor) return;

      // Save current selection
      const { from, to } = editor.state.selection;
      const currentNodePos = editor.state.selection.$from.pos;

      // Update content
      if (typeof newContent === 'string') {
        editor.commands.setContent(newContent);
      } else {
        editor.commands.setContent(newContent);
      }

      // Try multiple approaches to restore cursor position
      try {
        // Method 1: Direct position restoration
        editor.commands.setTextSelection({ from, to });
      } catch (e) {
        try {
          // Method 2: Find closest valid position
          const docSize = editor.state.doc.content.size;
          const newFrom = Math.min(from, docSize);
          editor.commands.setTextSelection(newFrom);
        } catch (error) {
          // Method 3: Fallback to a safe position
          editor.commands.focus('end');
        }
      }
    },
    [editor]
  );

  // Update editor content when props change
  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      // Only update content if the editor is empty, during initial load, or when content differs significantly
      if (editor.isEmpty || initialLoad.current) {
        // For initial load or empty editor, just set the content directly
        editor.commands.setContent(contentJson || content);
        // Mark initial load as complete
        initialLoad.current = false;
      } else {
        // For non-empty editor with content updates, we need to preserve cursor position
        // Only update if content is actually different
        const currentContent = editor.getHTML();
        const isSameContent = content && content === currentContent;

        const currentJson = editor.getJSON();
        const isSameJson =
          contentJson && JSON.stringify(contentJson) === JSON.stringify(currentJson);

        // If content hasn't changed (by either measure), don't update to avoid cursor jumps
        if (isSameContent || isSameJson) {
          return;
        }

        // Use the advanced cursor management helper function
        if (contentJson) {
          updateContentPreservingCursor(contentJson);
        } else if (content) {
          updateContentPreservingCursor(content);
        }
      }
    }
  }, [editor, content, contentJson, updateContentPreservingCursor]);

  // Text styling commands
  const setColor = useCallback(
    (color: string) => {
      editor?.chain().focus().setColor(color).run();
    },
    [editor]
  );

  // Sử dụng TextStyle với setMark thay vì một lệnh riêng cho backgroundColor
  const setBackgroundColor = useCallback(
    (color: string) => {
      if (editor) {
        editor.chain().focus().setMark('textStyle', { backgroundColor: color }).run();
      }
    },
    [editor]
  );

  const setFontFamily = useCallback(
    (fontFamily: string) => {
      editor?.chain().focus().setFontFamily(fontFamily).run();
    },
    [editor]
  );

  const setFontSize = useCallback(
    (fontSize: string) => {
      editor?.chain().focus().setFontSize(fontSize).run();
    },
    [editor]
  );

  // Link command
  const setLink = useCallback(
    (url: string) => {
      if (url === '') {
        editor?.chain().focus().unsetLink().run();
      } else {
        editor?.chain().focus().setLink({ href: url }).run();
      }
    },
    [editor]
  );

  // Image upload
  const addImage = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result && typeof e.target.result === 'string') {
          editor?.chain().focus().setResizableImage({ src: e.target.result }).run();
        }
      };
      reader.readAsDataURL(file);
    },
    [editor]
  );

  // Table operations
  const addTable = useCallback(
    (rows: number, cols: number) => {
      editor?.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
    },
    [editor]
  );

  const handleTableOperation = useCallback(
    (operation: string) => {
      switch (operation) {
        case 'addColumnBefore':
          editor?.chain().focus().addColumnBefore().run();
          break;
        case 'addColumnAfter':
          editor?.chain().focus().addColumnAfter().run();
          break;
        case 'deleteColumn':
          editor?.chain().focus().deleteColumn().run();
          break;
        case 'addRowBefore':
          editor?.chain().focus().addRowBefore().run();
          break;
        case 'addRowAfter':
          editor?.chain().focus().addRowAfter().run();
          break;
        case 'deleteRow':
          editor?.chain().focus().deleteRow().run();
          break;
        case 'deleteTable':
          editor?.chain().focus().deleteTable().run();
          break;
        case 'mergeCells':
          editor?.chain().focus().mergeCells().run();
          break;
        case 'splitCell':
          editor?.chain().focus().splitCell().run();
          break;
        case 'toggleHeaderColumn':
          editor?.chain().focus().toggleHeaderColumn().run();
          break;
        case 'toggleHeaderRow':
          editor?.chain().focus().toggleHeaderRow().run();
          break;
        case 'toggleHeaderCell':
          editor?.chain().focus().toggleHeaderCell().run();
          break;
        default:
          break;
      }
    },
    [editor]
  );

  // Add save method with proper HTML export
  const saveContent = useCallback(() => {
    if (!editor) return null;

    const rawHtml = editor.getHTML();
    const processedHtml = exportHtmlContent(rawHtml);

    return {
      rawHtml,
      processedHtml,
      json: editor.getJSON(),
    };
  }, [editor]);

  return {
    editor,
    editorContent,
    editorJson,
    setColor,
    setBackgroundColor,
    setFontFamily,
    setFontSize,
    setLink,
    addImage,
    addTable,
    handleTableOperation,
    saveContent,
    updateContentPreservingCursor,
  };
}
