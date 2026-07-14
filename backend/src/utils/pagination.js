import { PAGINATION } from '../config/constants.js';

/** Normalizes ?page & ?limit into safe integers and a SQL OFFSET. */
export const parsePagination = (query) => {
  const page = Math.max(PAGINATION.DEFAULT_PAGE, Number(query.page) || PAGINATION.DEFAULT_PAGE);
  const limit = Math.min(
    PAGINATION.MAX_LIMIT,
    Math.max(1, Number(query.limit) || PAGINATION.DEFAULT_LIMIT)
  );
  return { page, limit, offset: (page - 1) * limit };
};

/**
 * Column names can never be parameterised with `?`, so they must be validated
 * against a whitelist. This is the SQL-injection guard for ORDER BY.
 */
export const parseSort = (query, allowedColumns, fallbackColumn) => {
  const column = allowedColumns.includes(query.sortBy) ? query.sortBy : fallbackColumn;
  const direction = String(query.sortOrder).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  return { column, direction };
};
