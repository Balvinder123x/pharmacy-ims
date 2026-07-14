const TONES = {
  success: 'border-emerald-200 bg-white text-emerald-800',
  error: 'border-red-200 bg-white text-red-800',
};

export function Toast({ message, variant = 'success', onDismiss }) {
  return (
    <div
      role="status"
      className={`animate-fade-up flex items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg ${TONES[variant]}`}
    >
      <span
        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
          variant === 'error' ? 'bg-red-500' : 'bg-emerald-500'
        }`}
      />
      <p className="flex-1 leading-snug">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="rounded text-slate-400 transition-colors hover:text-slate-600"
      >
        ✕
      </button>
    </div>
  );
}
