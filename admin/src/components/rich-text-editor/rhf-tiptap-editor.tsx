import { styled } from '@mui/material/styles';
import type { Control, FieldValues, Path } from 'react-hook-form';
import { useController } from 'react-hook-form';
import TipTapEditor from './tiptap-editor';

const EditorWrapper = styled('div')(({ theme }) => ({
  marginBottom: theme.spacing(2),
}));

interface RHFTipTapEditorProps<T extends FieldValues> {
  name: Path<T>;
  control: Control<T>;
  placeholder?: string;
  height?: number;
  readOnly?: boolean;
}

/**
 * React Hook Form wrapper for the TipTap rich text editor.
 * Use this component in form dialogs to seamlessly integrate the editor with form validation.
 */
export default function RHFTipTapEditor<T extends FieldValues>({
  name,
  control,
  placeholder,
  height,
  readOnly,
}: RHFTipTapEditorProps<T>) {
  const {
    field: { value, onChange },
    fieldState: { error },
  } = useController({ name, control });

  // Check if we have content in JSON format
  const isJsonContent = value && typeof value === 'object' && value.type === 'doc';
  const htmlContent = isJsonContent ? '' : value || '';
  const jsonContent = isJsonContent ? value : undefined;

  const handleEditorChange = (html: string, json?: any) => {
    // Process HTML content to ensure consistent styling
    const processedHtml = html; // Already processed in the TipTap editor component

    // Store the JSON content if available, otherwise use processed HTML
    // This provides better persistence for complex content like resized images
    onChange(json || processedHtml);
  };

  // Button to trigger saving with processed HTML
  const handleExplicitSave = () => {
    if (typeof window !== 'undefined' && (window as any).tiptapSave) {
      (window as any).tiptapSave();
    }
  };

  return (
    <EditorWrapper>
      <TipTapEditor
        content={htmlContent}
        contentJson={jsonContent}
        onChange={handleEditorChange}
        placeholder={placeholder}
        height={height}
        readOnly={readOnly}
      />
      {error?.message && (
        <div style={{ color: 'red', fontSize: '0.75rem', marginTop: '0.25rem' }}>
          {error.message}
        </div>
      )}
    </EditorWrapper>
  );
}
