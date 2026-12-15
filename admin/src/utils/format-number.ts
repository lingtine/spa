/**
 * Format a number as currency
 * @param {number} number - The number to format
 * @param {string} currency - The currency code (default: 'VND')
 * @returns {string} Formatted currency string
 */
export function fCurrency(number: number, currency = 'VND'): string {
  const formatter = new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
  });

  return formatter.format(number);
}

/**
 * Format a number with thousand separators
 * @param {number} number - The number to format
 * @returns {string} Formatted number string
 */
export function fNumber(number: number): string {
  if (number === null || number === undefined || Number.isNaN(Number(number))) return '0';
  return new Intl.NumberFormat('vi-VN').format(number);
}

/**
 * vi-VN grouping with a high decimal cap — avoids rounding tiny amounts (e.g. 0,00395 → 0,004)
 * when the value is shown in formatted numeric inputs.
 */
export function fNumberFlexible(number: number, maxFractionDigits = 20): string {
  if (number === null || number === undefined || Number.isNaN(Number(number))) return '0';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(number);
}

/**
 * Parse vi-VN numeric typing: `.` = thousands, `,` = decimal.
 * Returns ASCII form with at most one `.` (decimal) or a trailing `.` while the user is still typing decimals.
 */
export function normalizeViDecimalInput(raw: string): string {
  const cleaned = raw.trim().replace(/\s/g, '').replace(/[^\d.,]/g, '');
  if (cleaned === '') return '';

  if (cleaned.includes(',')) {
    const lastComma = cleaned.lastIndexOf(',');
    const intPart = cleaned.slice(0, lastComma).replace(/\./g, '').replace(/,/g, '');
    const fracPart = cleaned.slice(lastComma + 1).replace(/\./g, '').replace(/,/g, '');

    if (cleaned.endsWith(',')) {
      const intDigits = intPart.replace(/[^\d]/g, '');
      return intDigits === '' ? '0.' : `${intDigits}.`;
    }
    if (fracPart === '') {
      return intPart === '' ? '0' : intPart;
    }
    return intPart === '' ? `0.${fracPart}` : `${intPart}.${fracPart}`;
  }

  if (cleaned.endsWith('.')) {
    const withoutTrail = cleaned.slice(0, -1).replace(/\./g, '');
    return withoutTrail === '' ? '0.' : `${withoutTrail}.`;
  }

  const dotCount = (cleaned.match(/\./g) ?? []).length;
  if (dotCount === 0) {
    return cleaned.replace(/[^\d]/g, '');
  }
  if (dotCount === 1) {
    const [a, b] = cleaned.split('.');
    if (b !== undefined && b.length === 3 && /^\d*$/.test(a) && /^\d{3}$/.test(b)) {
      return `${a}${b}`;
    }
    return `${a}.${b}`;
  }

  return cleaned.replace(/\./g, '');
}

/** Show form draft stored as ASCII (`1000.`) as vi-VN (`1.000,`). */
export function formatViCurrencyFieldDraft(asciiValue: string): string {
  if (asciiValue === '') return '';
  if (asciiValue.endsWith('.')) {
    const intAscii = asciiValue.slice(0, -1);
    if (intAscii === '') return '0,';
    const n = Number(intAscii);
    return Number.isNaN(n) ? asciiValue.replace('.', ',') : `${fNumberFlexible(n)},`;
  }
  if (/^\d+\.\d+$/.test(asciiValue)) {
    return fNumberFlexible(Number(asciiValue));
  }
  if (/^\d+$/.test(asciiValue)) {
    return fNumberFlexible(Number(asciiValue));
  }
  return asciiValue.replace('.', ',');
}

/**
 * Format a number as a percentage
 * @param {number} number - The number to format
 * @returns {string} Formatted percentage string
 */
export function fPercent(number: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'percent',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(number / 100);
}

/**
 * Format a number with specified decimal places
 * @param {number} number - The number to format
 * @param {number} decimals - Number of decimal places
 * @returns {string} Formatted number string
 */
export function fDecimal(number: number, decimals = 2): string {
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(number);
}

/**
 * Compact large numbers (e.g., 1000 -> 1K)
 * @param {number} number - The number to format
 * @returns {string} Formatted compact number
 */
export function fCompact(number: number): string {
  return new Intl.NumberFormat('vi-VN', {
    notation: 'compact',
    compactDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(number);
}
