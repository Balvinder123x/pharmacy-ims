export function Table({ children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  );
}

export function Thead({ children }) {
  return (
    <thead className="border-b border-slate-200 bg-slate-50/70">
      <tr>{children}</tr>
    </thead>
  );
}

/**
 * A sortable column header. Passing `sortKey` makes it clickable and shows the
 * current direction; omitting it renders a plain label.
 */
export function Th({ children, sortKey, sort, onSort, className = '' }) {
  const isActive = sortKey && sort?.sortBy === sortKey;

  if (!sortKey) {
    return (
      <th className={`px-5 py-3 text-xs font-semibold text-slate-600 ${className}`}>{children}</th>
    );
  }

  return (
    <th className={`px-5 py-3 text-xs font-semibold text-slate-600 ${className}`}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex items-center gap-1 rounded transition-colors hover:text-brand-600"
      >
        {children}
        <span className={`text-[10px] ${isActive ? 'text-brand-600' : 'text-slate-300'}`}>
          {isActive && sort.sortOrder === 'desc' ? '▼' : '▲'}
        </span>
      </button>
    </th>
  );
}

export function Tbody({ children }) {
  return <tbody className="divide-y divide-slate-100">{children}</tbody>;
}

export function Tr({ className = '', children, ...props }) {
  return (
    <tr className={`transition-colors hover:bg-slate-50/70 ${className}`} {...props}>
      {children}
    </tr>
  );
}

export function Td({ className = '', children, ...props }) {
  return (
    <td className={`px-5 py-3 text-slate-700 ${className}`} {...props}>
      {children}
    </td>
  );
}
