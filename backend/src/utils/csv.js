/** Escapes a single CSV cell (RFC 4180: wrap in quotes, double inner quotes). */
const escapeCell = (value) => {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/**
 * @param {Array<{key:string,label:string}>} columns
 * @param {Array<object>} rows
 */
export const toCsv = (columns, rows) => {
  const header = columns.map((c) => escapeCell(c.label)).join(',');
  const body = rows.map((row) =>
    columns.map((c) => escapeCell(row[c.key])).join(',')
  );
  return [header, ...body].join('\r\n');
};

export const sendCsv = (res, filename, csv) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.status(200).send('\uFEFF' + csv); // BOM so Excel reads UTF-8 correctly
};
