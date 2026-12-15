import Table from '@tiptap/extension-table';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TableRow from '@tiptap/extension-table-row';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import React from 'react';
import { ResizableImage } from './extensions/resizable-image';
import { exportHtmlContent, exportStandaloneHtml } from './utils/html-export';

interface RichTextEditorProps {
  initialContent?: string;
  onChange?: (html: string) => void;
  onSave?: (html: string) => void;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({
  initialContent = '',
  onChange,
  onSave,
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      ResizableImage.configure({
        inline: false,
        allowBase64: true,
        HTMLAttributes: {
          class: 'resizable-image',
        },
        debug: false,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: initialContent,
    onUpdate: ({ editor: editorInstance }) => {
      if (onChange) {
        // Send the raw HTML content for ongoing editing
        onChange(editorInstance.getHTML());
      }
    },
  });

  const handleSave = () => {
    if (!editor || !onSave) return;

    // Use our utility function to prepare the HTML with embedded styles
    const rawHtml = editor.getHTML();
    const exportedHtml = exportHtmlContent(rawHtml);

    // Call the onSave handler with the enhanced HTML
    onSave(exportedHtml);
  };

  // Optional: Function to generate a complete standalone HTML page
  const handleExportAsDocument = () => {
    if (!editor) return;

    const rawHtml = editor.getHTML();
    const standaloneHtml = exportStandaloneHtml(rawHtml, 'My Document');

    // Create a downloadable file
    const blob = new Blob([standaloneHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);

    // Create a link and trigger download
    const a = document.createElement('a');
    a.href = url;
    a.download = 'document.html';
    a.click();

    // Clean up
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rich-text-editor">
      <EditorContent editor={editor} />

      {onSave && (
        <div className="editor-actions">
          <button onClick={handleSave} className="save-button">
            Save
          </button>
          <button onClick={handleExportAsDocument} className="export-button">
            Export as HTML
          </button>
        </div>
      )}
    </div>
  );
};

export default RichTextEditor;
