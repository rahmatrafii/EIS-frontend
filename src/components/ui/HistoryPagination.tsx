interface HistoryPaginationProps {
  page: number;
  totalCount: number;
  pageSize: number;
  loading: boolean;
  onPage: (page: number) => void;
}

export function HistoryPagination({ page, totalCount, pageSize, loading, onPage }: HistoryPaginationProps) {
  const lastPage = Math.max(1, Math.ceil(totalCount / pageSize));
  if (lastPage === 1) return null;
  const buttonClass = "min-h-10 rounded-lg border border-outline-variant px-3 text-sm font-semibold text-primary focus-visible:outline-2 disabled:opacity-45";
  return (
    <nav aria-label="Halaman riwayat" className="col-span-full flex flex-wrap items-center gap-3 py-2">
      <button type="button" className={buttonClass} disabled={page <= 1 || loading} onClick={() => onPage(page - 1)}>
        Sebelumnya
      </button>
      <span role="status" className="text-sm text-on-surface-variant">
        {loading ? "Memuat riwayat…" : `Halaman ${page} dari ${lastPage}`}
      </span>
      <button type="button" className={buttonClass} disabled={page >= lastPage || loading} onClick={() => onPage(page + 1)}>
        Berikutnya
      </button>
    </nav>
  );
}
