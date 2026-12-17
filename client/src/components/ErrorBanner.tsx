interface ErrorBannerProps {
  message: string;
  onDismiss: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="mx-auto mt-3 flex max-w-screen-2xl items-center justify-between gap-4 rounded-2xl border border-[#DC5347]/30 bg-[#FDF2F0] px-4 py-3 text-sm text-[#9E3329] shadow-[0_2px_8px_rgba(56,43,31,0.04)]"
    >
      <div className="flex items-center gap-2.5">
        <svg
          className="h-4 w-4 shrink-0 text-[#DC5347]"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
            clipRule="evenodd"
          />
        </svg>
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded-full px-3 py-1 text-xs font-medium text-[#9E3329] transition hover:bg-[#DC5347]/15 focus:outline-none focus:ring-2 focus:ring-[#DC5347]/40"
      >
        Dismiss
      </button>
    </div>
  );
}
