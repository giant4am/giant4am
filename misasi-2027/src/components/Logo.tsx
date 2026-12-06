export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span
        aria-hidden
        className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-[0.95rem] font-black text-white"
      >
        미
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[1.05rem] font-black tracking-tight text-brand">미사시</span>
        <span className="text-[0.62rem] font-semibold tracking-[0.18em] text-brand-mid">MISASI</span>
      </span>
    </span>
  );
}
