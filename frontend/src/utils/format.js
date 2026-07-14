const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

export const formatCurrency = (value) => currency.format(Number(value) || 0);

export const formatCompactCurrency = (value) => {
  const amount = Number(value) || 0;
  if (amount >= 1_00_000) return `₹${(amount / 1_00_000).toFixed(1)}L`;
  if (amount >= 1_000) return `₹${(amount / 1_000).toFixed(1)}K`;
  return `₹${amount.toFixed(0)}`;
};

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

/** For <input type="date">, which needs YYYY-MM-DD. */
export const toInputDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export const formatMonth = (value) => {
  const [year, month] = String(value).split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
};

export const daysUntil = (value) =>
  Math.ceil((new Date(value) - new Date()) / (1000 * 60 * 60 * 24));

/** Turns any axios/API failure into a single readable sentence. */
export const errorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Something went wrong';
