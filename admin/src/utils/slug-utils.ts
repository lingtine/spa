/**
 * Converts a string to a URL-friendly slug:
 * - Converts to lowercase
 * - Replaces spaces with hyphens
 * - Removes special characters
 * - Converts Vietnamese characters to non-accented equivalents
 */
export function generateSlug(text: string): string {
  if (!text) return '';

  const vietnameseChars = {
    'à|á|ả|ã|ạ|ă|ằ|ắ|ẳ|ẵ|ặ|â|ầ|ấ|ẩ|ẫ|ậ|À|Á|Ả|Ã|Ạ|Ă|Ằ|Ắ|Ẳ|Ẵ|Ặ|Â|Ầ|Ấ|Ẩ|Ẫ|Ậ': 'a',
    'đ|Đ': 'd',
    'è|é|ẻ|ẽ|ẹ|ê|ề|ế|ể|ễ|ệ|È|É|Ẻ|Ẽ|Ẹ|Ê|Ề|Ế|Ể|Ễ|Ệ': 'e',
    'ì|í|ỉ|ĩ|ị|Ì|Í|Ỉ|Ĩ|Ị': 'i',
    'ò|ó|ỏ|õ|ọ|ô|ồ|ố|ổ|ỗ|ộ|ơ|ờ|ớ|ở|ỡ|ợ|Ò|Ó|Ỏ|Õ|Ọ|Ô|Ồ|Ố|Ổ|Ỗ|Ộ|Ơ|Ờ|Ớ|Ở|Ỡ|Ợ': 'o',
    'ù|ú|ủ|ũ|ụ|ư|ừ|ứ|ử|ữ|ự|Ù|Ú|Ủ|Ũ|Ụ|Ư|Ừ|Ứ|Ử|Ữ|Ự': 'u',
    'ỳ|ý|ỷ|ỹ|ỵ|Ỳ|Ý|Ỷ|Ỹ|Ỵ': 'y',
  };

  let normalizedText = text.toLowerCase();

  Object.entries(vietnameseChars).forEach(([pattern, replacement]) => {
    normalizedText = normalizedText.replace(new RegExp(`${pattern}`, 'g'), replacement);
  });

  return normalizedText
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/[^\w-]+/g, '') // Remove all non-word chars
    .replace(/--+/g, '-') // Replace multiple hyphens with single hyphen
    .replace(/^-+/, '') // Trim hyphens from start
    .replace(/-+$/, ''); // Trim hyphens from end
}
