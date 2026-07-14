export function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
        ℞
      </span>
      {!compact && (
        <span className="text-base font-semibold tracking-tight text-slate-900">MediStock</span>
      )}
    </div>
  );
}
