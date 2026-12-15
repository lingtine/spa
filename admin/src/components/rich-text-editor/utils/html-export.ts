/**
 * Utility for exporting rich text editor content with styles
 * for consistent rendering across different devices/contexts
 */

// Default styles for resizable images and tables
const exportStyles = `
/* Image styles */
.image-resizer {
  position: relative;
  display: inline-block;
  margin: 8px 0;
}

.image-resizer img.resizable-image {
  display: block;
  max-width: 100%;
}

/* Table styles */
table, .editor-table {
  border-collapse: collapse;
  table-layout: fixed;
  width: 100%;
  margin: 0;
  overflow: hidden;
}

td, th, .table-cell, .table-header {
  min-width: 1em;
  border: 1px solid #ddd;
  padding: 3px 5px;
  vertical-align: top;
  box-sizing: border-box;
  position: relative;
}

th, .table-header {
  font-weight: bold;
  text-align: left;
  background-color: #f1f3f5;
}

.tableWrapper {
  margin: 1em 0;
  overflow-x: auto;
}

/* Text styles */
.text-style[style*="color: #ff0000"] {
  color: #ff0000 !important;
}

.text-style[style*="color: #00ff00"] {
  color: #00ff00 !important;
}

.text-style[style*="color: #0000ff"] {
  color: #0000ff !important;
}

/* Support all inline color styles */
[style*="color:"] {
  color: inherit;
}

/* Alignment styles */
[style*="text-align: center"] {
  text-align: center !important;
}

[style*="text-align: right"] {
  text-align: right !important;
}

[style*="text-align: left"] {
  text-align: left !important;
}

[style*="text-align: justify"] {
  text-align: justify !important;
}

/* General content styles */
.rich-text-content {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
  color: #333;
  line-height: 1.5;
}

.rich-text-content p {
  margin: 1em 0;
}

.rich-text-content h1, .rich-text-content h2, .rich-text-content h3, 
.rich-text-content h4, .rich-text-content h5, .rich-text-content h6 {
  margin: 1em 0 0.5em;
  font-weight: 600;
}

.rich-text-content ul, .rich-text-content ol {
  padding-left: 1.5em;
  margin: 1em 0;
}

.rich-text-content blockquote {
  border-left: 3px solid #ddd;
  margin: 1em 0;
  padding-left: 1em;
  color: #666;
}

.rich-text-content code {
  background: #f5f5f5;
  border-radius: 3px;
  padding: 0.2em 0.4em;
  font-family: monospace;
}

.rich-text-content pre {
  background: #f5f5f5;
  border-radius: 3px;
  padding: 0.75em 1em;
  overflow-x: auto;
}

.rich-text-content a {
  color: #1a73e8;
  text-decoration: underline;
}

/* Table row styles */
.table-row {
  border: none;
}

/* Add specific TipTap classes */
.ProseMirror {
  position: relative;
}

.ProseMirror table {
  border-collapse: collapse;
  table-layout: fixed;
  width: 100%;
  margin: 0;
  overflow: hidden;
}

.ProseMirror td, .ProseMirror th {
  min-width: 1em;
  border: 1px solid #ddd;
  padding: 3px 5px;
  vertical-align: top;
  box-sizing: border-box;
  position: relative;
}
`;

/**
 * Prepares HTML content for export by embedding necessary styles
 */
export function prepareHtmlForExport(htmlContent: string): string {
  // Create a wrapper with embedded styles
  return `
<div class="rich-text-content">
  <style>
    ${exportStyles}
  </style>
  ${htmlContent}
</div>
  `.trim();
}

/**
 * Fixes image dimensions by converting CSS styles to inline attributes
 * ensuring they render correctly outside the editor context
 */
export function optimizeImagesForExport(htmlContent: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, 'text/html');

  // Process resizable images
  const imageWrappers = doc.querySelectorAll('.image-resizer');
  imageWrappers.forEach((wrapper) => {
    const img = wrapper.querySelector('img');
    if (!img) return;

    // Cast to HTMLImageElement to access style property
    const imgElement = img as HTMLImageElement;

    // Get width and height from style or attributes
    const style = imgElement.getAttribute('style') || '';
    const widthMatch = style.match(/width:\s*([^;]+)/);
    const heightMatch = style.match(/height:\s*([^;]+)/);

    // Extract dimensions
    const width = widthMatch ? widthMatch[1].trim() : imgElement.getAttribute('width');
    const height = heightMatch ? heightMatch[1].trim() : imgElement.getAttribute('height');

    // Apply dimensions directly to the img as attributes and inline styles
    if (width) {
      // Store numeric width without px for the width attribute
      const numericWidth = width.replace(/px$/, '');
      imgElement.setAttribute('width', numericWidth);

      // Ensure the style has pixel units
      const widthWithPx = width.endsWith('px') ? width : `${width}px`;

      // Apply width inline style with !important to override any container styles
      const currentStyle = imgElement.getAttribute('style') || '';
      const newStyle =
        currentStyle.replace(/width:\s*[^;]+;?/g, '') + ` width: ${widthWithPx} !important;`;
      imgElement.setAttribute('style', newStyle);
    }

    if (height && height !== 'auto') {
      // Store numeric height without px for the height attribute
      const numericHeight = height.replace(/px$/, '');
      imgElement.setAttribute('height', numericHeight);

      // Ensure the style has pixel units
      const heightWithPx = height.endsWith('px') ? height : `${height}px`;

      // Apply height inline style with !important to override any container styles
      const currentStyle = imgElement.getAttribute('style') || '';
      const newStyle =
        currentStyle.replace(/height:\s*[^;]+;?/g, '') + ` height: ${heightWithPx} !important;`;
      imgElement.setAttribute('style', newStyle);
    }

    // Set the wrapper width to match the image width
    if (width) {
      const wrapperStyle = wrapper.getAttribute('style') || '';
      const newWrapperStyle =
        wrapperStyle.replace(/width:\s*[^;]+;?/g, '') +
        ` width: ${width.endsWith('px') ? width : `${width}px`} !important; display: inline-block;`;
      wrapper.setAttribute('style', newWrapperStyle);
    }

    // Remove resize handles if present
    const handles = wrapper.querySelectorAll('.resize-handle');
    handles.forEach((handle) => handle.remove());
  });

  // Also process any standalone images (not in resizer)
  const standaloneImages = doc.querySelectorAll('img:not(.image-resizer img)');
  standaloneImages.forEach((img) => {
    const imgElement = img as HTMLImageElement;

    // Get dimensions from style or attributes
    const style = imgElement.getAttribute('style') || '';
    const widthMatch = style.match(/width:\s*([^;]+)/);
    const heightMatch = style.match(/height:\s*([^;]+)/);

    // Extract dimensions
    const width = widthMatch ? widthMatch[1].trim() : imgElement.getAttribute('width');
    const height = heightMatch ? heightMatch[1].trim() : imgElement.getAttribute('height');

    // Apply dimensions directly
    if (width) {
      const numericWidth = width.replace(/px$/, '');
      imgElement.setAttribute('width', numericWidth);

      const widthWithPx = width.endsWith('px') ? width : `${width}px`;
      const currentStyle = imgElement.getAttribute('style') || '';
      const newStyle =
        currentStyle.replace(/width:\s*[^;]+;?/g, '') + ` width: ${widthWithPx} !important;`;
      imgElement.setAttribute('style', newStyle);
    }

    if (height && height !== 'auto') {
      const numericHeight = height.replace(/px$/, '');
      imgElement.setAttribute('height', numericHeight);

      const heightWithPx = height.endsWith('px') ? height : `${height}px`;
      const currentStyle = imgElement.getAttribute('style') || '';
      const newStyle =
        currentStyle.replace(/height:\s*[^;]+;?/g, '') + ` height: ${heightWithPx} !important;`;
      imgElement.setAttribute('style', newStyle);
    }
  });

  return doc.body.innerHTML;
}

/**
 * Apply text styles to ensure color and alignment are preserved
 */
export function optimizeTextStylesForExport(htmlContent: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, 'text/html');

  // Process text color styles
  const colorSpans = doc.querySelectorAll('.text-style[style*="color:"]');
  colorSpans.forEach((span) => {
    const element = span as HTMLElement;
    const styleAttr = element.getAttribute('style') || '';
    const colorMatch = styleAttr.match(/color:\s*([^;]+)/);

    if (colorMatch && colorMatch[1]) {
      const color = colorMatch[1].trim();
      // Make sure the color is applied as an important inline style
      element.style.color = color;
    }
  });

  // Process paragraph alignment
  const alignedParagraphs = doc.querySelectorAll('p[style*="text-align"]');
  alignedParagraphs.forEach((p) => {
    const element = p as HTMLElement;
    const styleAttr = element.getAttribute('style') || '';
    const alignMatch = styleAttr.match(/text-align:\s*([^;]+)/);

    if (alignMatch && alignMatch[1]) {
      const alignment = alignMatch[1].trim();
      // Make sure alignment is applied as important
      element.style.textAlign = alignment;
    }
  });

  return doc.body.innerHTML;
}

/**
 * Optimize tables for export by ensuring they have the right styles
 */
export function optimizeTablesForExport(htmlContent: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, 'text/html');

  // Add inline styles to tables
  const tables = doc.querySelectorAll('table, .editor-table');
  tables.forEach((table) => {
    // Add table inline styles
    const tableElement = table as HTMLTableElement;
    tableElement.style.borderCollapse = 'collapse';
    tableElement.style.tableLayout = 'fixed';
    tableElement.style.width = '100%';
    tableElement.style.margin = '0';
    tableElement.style.overflow = 'hidden';

    // Style table cells
    const cells = table.querySelectorAll('th, td, .table-cell, .table-header');
    cells.forEach((cell) => {
      const cellElement = cell as HTMLTableCellElement;
      cellElement.style.border = '1px solid #ddd';
      cellElement.style.padding = '3px 5px';
      cellElement.style.verticalAlign = 'top';
      cellElement.style.minWidth = '1em';
      cellElement.style.boxSizing = 'border-box';
      cellElement.style.position = 'relative';

      // Additional style for header cells
      if (cell.tagName.toLowerCase() === 'th' || cell.classList.contains('table-header')) {
        cellElement.style.fontWeight = 'bold';
        cellElement.style.backgroundColor = '#f1f3f5';
        cellElement.style.textAlign = 'left';
      }
    });

    // Preserve width attributes from colgroup
    const colgroups = table.querySelectorAll('colgroup col');
    colgroups.forEach((col) => {
      const colElement = col as HTMLElement;
      const width = colElement.getAttribute('style')?.match(/width:\s*([^;]+)/)?.[1];
      const minWidth = colElement.getAttribute('style')?.match(/min-width:\s*([^;]+)/)?.[1];

      if (width || minWidth) {
        colElement.style.width = width || 'auto';
        colElement.style.minWidth = minWidth || 'auto';
      }
    });

    // Wrap tables in a wrapper div for overflow handling if not already wrapped
    if (!table.parentElement?.classList.contains('tableWrapper')) {
      const wrapper = doc.createElement('div');
      wrapper.className = 'tableWrapper';
      wrapper.style.margin = '1em 0';
      wrapper.style.overflowX = 'auto';

      // Replace table with wrapped table
      const parent = table.parentNode;
      if (parent) {
        wrapper.appendChild(table.cloneNode(true));
        parent.replaceChild(wrapper, table);
      }
    }
  });

  return doc.body.innerHTML;
}

/**
 * Complete export function that applies all optimizations
 */
export function exportHtmlContent(htmlContent: string): string {
  let processedHtml = htmlContent;
  processedHtml = optimizeImagesForExport(processedHtml);
  processedHtml = optimizeTextStylesForExport(processedHtml);
  processedHtml = optimizeTablesForExport(processedHtml);
  return prepareHtmlForExport(processedHtml);
}

/**
 * Exports HTML with standalone full page structure for complete portability
 */
export function exportStandaloneHtml(
  htmlContent: string,
  title: string = 'Exported Content'
): string {
  let processedHtml = htmlContent;
  processedHtml = optimizeImagesForExport(processedHtml);
  processedHtml = optimizeTextStylesForExport(processedHtml);
  processedHtml = optimizeTablesForExport(processedHtml);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    ${exportStyles}
    body {
      margin: 0;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
    }
    .rich-text-content {
      max-width: 800px;
      margin: 0 auto;
    }
  </style>
</head>
<body>
  <div class="rich-text-content">
    ${processedHtml}
  </div>
</body>
</html>
  `.trim();
}
