export function Progress({ current, total, label }: { current: number; total: number; label?: string }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[0.9rem] font-bold text-brand">
        <span>{label ?? `${current} / ${total} 단계`}</span>
        <span>{pct}%</span>
      </div>
      <div
        className="h-3 w-full overflow-hidden rounded-full bg-brand-line"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-label="진행률"
      >
        <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
