/**
 * Slugify a string
 * @param {string} str - The string to slugify
 * @returns {string} - The slugified string
 * @example
 * slugify('Hello World!') // 'hello-world'
 * slugify('  some string with spaces  ') // 'some-string-with-spaces'
 * slugify('!@#$%^&*()_+') // ''
 */
export function slugify(str: string): string {
  if (typeof str !== 'string') {
    return '';
  }

  return str
    .toLowerCase()
    .trim()
    .replace(/[àáạảãâầấậẩẫăằắặẳẵ]/g, 'a')
    .replace(/[èéẹẻẽêềếệểễ]/g, 'e')
    .replace(/[ìíịỉĩ]/g, 'i')
    .replace(/[òóọỏõôồốộổỗơờớợởỡ]/g, 'o')
    .replace(/[ùúụủũưừứựửữ]/g, 'u')
    .replace(/[ỳýỵỷỹ]/g, 'y')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, '-') // collapse whitespace and replace by -
    .replace(/--+/g, '-') // collapse dashes
    .replace(/[^\w-]+/g, ''); // remove all non-word chars
}
