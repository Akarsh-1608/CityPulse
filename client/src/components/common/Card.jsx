export function Card({ title, subtitle, action, children, className = '', bodyClassName = '' }) {
  return (
    <section className={`cp-card min-w-0 ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-slate-100 dark:border-slate-800/80 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0 flex-1">
            {title && (
              <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className={`p-4 sm:p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
