const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 'YYYY-MM' becomes 'Month YYYY'. Avoids locale and time-zone differences between build and browser. */
export function formatDate(date: string | null): string {
  if (!date) return 'Date to be added';
  const [year, month] = date.split('-');
  const name = month ? MONTHS[Number(month) - 1] : undefined;
  return name ? `${name} ${year}` : year!;
}
