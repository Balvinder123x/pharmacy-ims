const TONES = {
  brand: 'bg-brand-50 text-brand-700 ring-brand-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export function Badge({ tone = 'slate', children }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

/** Maps a medicine row to the one badge that matters most. */
export function StockBadge({ medicine }) {
  if (medicine.is_expired) return <Badge tone="red">Expired</Badge>;
  if (medicine.stock === 0) return <Badge tone="red">Out of stock</Badge>;
  if (medicine.is_low_stock) return <Badge tone="amber">Low stock</Badge>;
  return <Badge tone="green">In stock</Badge>;
}

export function OrderStatusBadge({ status }) {
  const tone = { PENDING: 'amber', COMPLETED: 'green', CANCELLED: 'red' }[status] || 'slate';
  return <Badge tone={tone}>{status.charAt(0) + status.slice(1).toLowerCase()}</Badge>;
}
