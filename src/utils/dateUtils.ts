/**
 * Formats a date string to the YYYY-MM-DD format.
 */
export const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return "";

  const matchIso = dateStr.match(/^(\d{4}-\d{2}-\d{2})/);
  if (matchIso) {
    return matchIso[1];
  }

  const matchDmy = dateStr.match(/^(\d{2})[/-](\d{2})[/-](\d{4})/);
  if (matchDmy) {
    const [, day, month, year] = matchDmy;
    return `${year}-${month}-${day}`;
  }

  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
  } catch {
    // Ignore error
  }

  return dateStr;
};
