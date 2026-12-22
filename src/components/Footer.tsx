export function Footer() {
  return (
    <footer className="relative z-10 border-t border-slate-200/80 dark:border-white/[0.08] py-8 px-4 text-center">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-2.5">
        <p className="text-xs text-[#64748b] dark:text-[#9c9c9d]">
          &copy; 2026 MetaClean Studio. All rights reserved. &middot; Developed
          by{" "}
          <span className="font-semibold text-[#0f172a] dark:text-white">
            Farhan Shahriar Polok
          </span>
        </p>
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-white/[0.03] px-3.5 py-1 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-sky-400" />
          <span className="text-[11px] font-mono text-[#475569] dark:text-sky-200/90">
            100% AI Trace Strip &middot; Sharp + Gemini &middot; Stateless
            Processing
          </span>
        </div>
      </div>
    </footer>
  );
}
