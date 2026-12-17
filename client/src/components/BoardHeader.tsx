interface BoardHeaderProps {
  searchQuery: string;
  activeTaskCount: number;
  onSearchChange: (query: string) => void;
  onAddSectionClick: () => void;
}

export function BoardHeader({
  searchQuery,
  activeTaskCount,
  onSearchChange,
  onAddSectionClick,
}: BoardHeaderProps) {
  const taskLabel = activeTaskCount === 1 ? 'task' : 'tasks';

  return (
    <header className="sticky top-0 z-20 border-b border-[#EAE3D9] bg-[#FAF8F4]/95 backdrop-blur-xs">
      <div className="mx-auto grid max-w-screen-2xl grid-cols-[1fr_auto] items-center gap-x-3 gap-y-3 px-4 py-3 sm:grid-cols-[1fr_minmax(0,28rem)_1fr] sm:gap-4 sm:px-6 sm:py-4">
        <div className="min-w-0 justify-self-start">
          <h1 className="font-display text-2xl leading-tight font-normal tracking-tight text-[#1C1917] sm:text-[30px]">
            My Personal Board
          </h1>
          <p className="mt-0.5 text-xs text-[#78716C] sm:text-[13px]">
            Focus on what matters today · {activeTaskCount} active {taskLabel}{' '}
            remaining
          </p>
        </div>

        <div className="relative col-span-2 order-3 w-full sm:col-span-1 sm:order-2 sm:mx-auto sm:max-w-md">
          <svg
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C837A]"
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
            className="w-full rounded-full border border-[#E2DACD] bg-[#F5F1EA] py-2 pr-9 pl-10 text-base text-[#1C1917] placeholder:text-[#8C837A] transition focus:border-[#A89F94] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#292524]/10 sm:py-2 sm:pr-8 sm:text-sm"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full text-[#8C837A] hover:bg-[#EAE3D9] hover:text-[#292524] focus:outline-none focus:ring-2 focus:ring-[#292524]/20 sm:h-6 sm:w-6"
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

        <button
          type="button"
          onClick={onAddSectionClick}
          className="order-2 inline-flex shrink-0 touch-manipulation items-center gap-1.5 justify-self-end rounded-full bg-[#292524] px-4 py-2 text-xs font-medium text-[#FAF8F5] shadow-[0_2px_8px_rgba(41,37,36,0.16)] transition hover:bg-[#1C1917] active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#292524] focus:ring-offset-2 focus:ring-offset-[#FAF8F4] sm:order-3 sm:px-4.5 sm:py-2.5 sm:text-sm"
        >
          + Add Section
        </button>
      </div>
    </header>
  );
}
