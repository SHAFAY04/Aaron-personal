import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

const COLLAPSED_ROW_LIMIT = 5;

export default function CollapsibleTableWrapper<T>({
  title,
  totalRows,
  data,
  renderTable,
  actions,
}: {
  title: React.ReactNode;
  totalRows: number;
  data: T[];
  renderTable: (visibleData: T[]) => React.ReactNode;
  actions?: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const canCollapse = totalRows > COLLAPSED_ROW_LIMIT;
  const visibleData =
    canCollapse && !expanded ? data.slice(0, COLLAPSED_ROW_LIMIT) : data;

  return (
    <div>
      {title && (
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <ChevronRight className="w-3.5 h-3.5 text-forest-420 shrink-0" />
            <h4 className="text-sm font-semibold text-forest-830">{title}</h4>
            <span className="text-xs text-forest-420 font-medium shrink-0">
              {totalRows} {totalRows === 1 ? 'row' : 'rows'}
            </span>
          </div>
          {actions && (
            <div className="flex items-center gap-3 shrink-0">{actions}</div>
          )}
        </div>
      )}
      {renderTable(visibleData)}
      {canCollapse && (
        <div className="flex justify-center mt-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-primary bg-primary/5 hover:bg-primary/10 border border-primary/20 rounded-lg transition-all duration-150"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
            />
            {expanded ? 'Show less' : `Show all ${totalRows} rows`}
          </button>
        </div>
      )}
    </div>
  );
}
