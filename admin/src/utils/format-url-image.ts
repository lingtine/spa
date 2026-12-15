// Define the default image path as a constant string referencing the public asset
const IMAGE_DEFAULT = '';

export function getImageServer(filename: string) {
  if (!filename || filename === '') {
    return IMAGE_DEFAULT;
  }

  if (filename.startsWith('https://') || filename.startsWith('http://')) {
    return filename;
  }

  const baseUrl = import.meta.env.VITE_BASE_URL || '';
  // Ensure there's a proper separation between base URL and the filename
  const separator = baseUrl && !baseUrl.endsWith('/') && !filename.startsWith('/') ? '/' : '';

  return `${baseUrl}${separator}${filename}`;
}
