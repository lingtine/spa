# Rich Text Editor with Consistent Export

This rich text editor component enables you to create formatted content with resizable images and tables that will display consistently across different devices and contexts.

## Features

- Rich text editing with TipTap
- Resizable images with preserved dimensions
- Tables with proper rendering
- Export functionality with embedded styles
- Consistent rendering across different devices

## Usage Example

### Editor Component

```tsx
import RichTextEditor from './components/rich-text-editor/RichTextEditor';

const MyForm = () => {
  const [content, setContent] = useState('');
  const [savedContent, setSavedContent] = useState('');

  const handleContentChange = (html) => {
    setContent(html);
  };

  const handleSave = (exportedHtml) => {
    // Save the HTML with embedded styles to your database
    setSavedContent(exportedHtml);
    // Or send to your API
    // api.saveContent(exportedHtml);
  };

  return (
    <div>
      <h2>Edit Content</h2>
      <RichTextEditor initialContent={content} onChange={handleContentChange} onSave={handleSave} />
    </div>
  );
};
```

### Display Component

```tsx
import RichTextDisplay from './components/rich-text-editor/RichTextDisplay';

const ContentViewer = ({ htmlContent }) => {
  return (
    <div className="content-container">
      <h2>Saved Content</h2>
      <RichTextDisplay content={htmlContent} />
    </div>
  );
};
```

### Complete Example

```tsx
import React, { useState } from 'react';
import RichTextEditor from './components/rich-text-editor/RichTextEditor';
import RichTextDisplay from './components/rich-text-editor/RichTextDisplay';

const EditorPage = () => {
  const [content, setContent] = useState('');
  const [savedContent, setSavedContent] = useState('');

  const handleContentChange = (html) => {
    setContent(html);
  };

  const handleSave = (exportedHtml) => {
    setSavedContent(exportedHtml);
    // Save to database or API here
  };

  return (
    <div className="editor-page">
      <div className="editor-section">
        <h2>Edit Content</h2>
        <RichTextEditor
          initialContent={content}
          onChange={handleContentChange}
          onSave={handleSave}
        />
      </div>

      {savedContent && (
        <div className="preview-section">
          <h2>Preview</h2>
          <RichTextDisplay content={savedContent} />
        </div>
      )}
    </div>
  );
};

export default EditorPage;
```

## How It Works

1. The `RichTextEditor` component captures the content from TipTap editor
2. When saving, the content is processed by the `exportHtmlContent` utility
3. This utility:
   - Injects necessary CSS styles into the HTML
   - Applies inline styles to images and tables
   - Ensures dimensions are preserved in the exported content
4. The `RichTextDisplay` component renders the exported HTML with all styles intact

## API Reference

### RichTextEditor

| Prop             | Type     | Description                                             |
| ---------------- | -------- | ------------------------------------------------------- |
| `initialContent` | string   | Initial HTML content to display in the editor           |
| `onChange`       | function | Callback that receives raw HTML as editing occurs       |
| `onSave`         | function | Callback that receives the fully styled HTML when saved |

### RichTextDisplay

| Prop        | Type   | Description                                       |
| ----------- | ------ | ------------------------------------------------- |
| `content`   | string | The HTML content with embedded styles to display  |
| `className` | string | Optional CSS class name for styling the container |

### Utility Functions

The `html-export.ts` utility provides these functions:

- `exportHtmlContent(htmlContent: string)`: Processes HTML and embeds styles
- `exportStandaloneHtml(htmlContent: string, title?: string)`: Creates a complete HTML document
- `optimizeImagesForExport(htmlContent: string)`: Ensures images render correctly
- `optimizeTablesForExport(htmlContent: string)`: Ensures tables render correctly
