interface BoardHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAddSectionClick: () => void;
}

export function BoardHeader({
  searchQuery,
  onSearchChange,
  onAddSectionClick,
}: BoardHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sm font-semibold text-white"
            aria-hidden="true"
          >
            ✓
          </div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
            Personal Todo Board
          </h1>
        </div>

        <button
          type="button"
          onClick={onAddSectionClick}
          className="shrink-0 touch-manipulation rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 sm:hidden"
        >
          + Add Section
        </button>

        <div className="relative w-full sm:w-auto sm:max-w-xs sm:flex-1">
          <svg
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
              clipRule="evenodd"
            />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search Tasks..."
            aria-label="Search Tasks"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-9 pl-9 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:py-1.5 sm:pr-8 sm:text-sm"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center touch-manipulation rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:right-2 sm:h-6 sm:w-6"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
