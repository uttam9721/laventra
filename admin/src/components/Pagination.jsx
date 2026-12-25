import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pt-1 text-[13px] text-[#6b5963]">
      <div className="flex items-center gap-3">
        <span>
          Showing <strong className="text-[#2a0f1e]">{start}–{end}</strong> of{' '}
          <strong className="text-[#2a0f1e]">{totalItems}</strong>
        </span>
        {onPageSizeChange && (
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-8 px-2.5 rounded-[8px] bg-white border border-[#eedde4] text-[12px] text-[#2a0f1e] focus:outline-none focus:border-[#b51e5e]"
          >
            <option value={7}>7 / page</option>
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
          </select>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
          className="w-8 h-8 rounded-[8px] bg-white border border-[#eedde4] flex items-center justify-center text-[#2a0f1e] hover:border-[#b51e5e] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {pages.map((n) => {
          const active = safePage === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onPageChange(n)}
              className={`min-w-8 h-8 px-2 rounded-[8px] text-[13px] font-medium transition cursor-pointer ${
                active
                  ? 'bg-[#b51e5e] text-white'
                  : 'bg-white border border-[#eedde4] text-[#2a0f1e] hover:border-[#b51e5e]'
              }`}
            >
              {n}
            </button>
          );
        })}

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
          className="w-8 h-8 rounded-[8px] bg-white border border-[#eedde4] flex items-center justify-center text-[#2a0f1e] hover:border-[#b51e5e] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
