import dayjs from 'dayjs';

/** Formats a date (ISO string, Date or timestamp) as DD/MM/YYYY HH:mm. */
export const formatDate = (value: string | number | Date): string =>
  value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '';

export default formatDate;
