import * as React from "react";
import ReactDOM from "react-dom";
import { ArrowDown, ArrowUp, Check, Loader2, MoreVertical } from "lucide-react";

import { cn } from "@/utils/cn";
import { formatDate, formatDateTime } from "@/lib/helper";
import { Loader } from "@/components/common";
import {
  DataTableColumn,
  DataTableListingSort,
  DataTableProps,
  RowClassName,
} from "@/types";
import { SortEnum } from "@/constants/enums";
import { StatusChip } from "./StatusChip";
import { Button } from "../ui";

function resolveRowClassName<T>(rowClassName: RowClassName<T> | undefined, item: T, index: number) {
  if (typeof rowClassName === "function") {
    return rowClassName(item, index);
  }
  return rowClassName;
}

function getVisiblePages(totalPages: number) {
  if (totalPages <= 3) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  return [1, 2, 3, "ellipsis", totalPages] as const;
}

function getNestedFieldValue<T>(item: T, field?: keyof T | string): unknown {
  if (!field) return undefined;
  if (typeof field !== "string") return item[field];

  return field.split(".").reduce<unknown>((acc, key) => {
    if (acc == null || typeof acc !== "object") return undefined;
    return (acc as Record<string, unknown>)[key];
  }, item as unknown);
}

function isEmptyValue(value: unknown) {
  return value === null || value === undefined || value === "";
}

function formatValueByType(value: unknown, format: DataTableColumn<any>["format"]) {
  if (!format || format === "none") return value;
  if (isEmptyValue(value)) return value;

  switch (format) {
    case "uppercase":
      return String(value).toUpperCase();
    case "number": {
      const numeric = Number(value);
      return Number.isFinite(numeric) ? numeric.toLocaleString("en-US") : value;
    }
    case "integer": {
      const numeric = Number(value);
      return Number.isFinite(numeric)
        ? numeric.toLocaleString("en-US", { maximumFractionDigits: 0 })
        : value;
    }
    case "currency":
    case "currency-2": {
      const numeric = Number(value);
      return Number.isFinite(numeric)
        ? numeric.toLocaleString("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 2,
        })
        : value;
    }
    case "currency-0": {
      const numeric = Number(value);
      return Number.isFinite(numeric)
        ? numeric.toLocaleString("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        })
        : value;
    }
    case "size-kb": {
      const numeric = Number(value);
      return Number.isFinite(numeric) ? `${numeric.toLocaleString("en-US")} KB` : value;
    }
    default:
      return value;
  }
}

function getDefaultCellClass<T>(column: DataTableColumn<T>) {
  switch (column.type) {
    case "actions":
      return "justify-end";
    case "text":
    case "date":
    case "dateTime":
    case "chain-date":
      return "text-sm text-forest-560 truncate";
    case "icon-text":
      return "text-sm text-forest-900";
    case "status":
      return "w-max";
    default:
      return "";
  }
}

function renderColumnValue<T>(column: DataTableColumn<T>, item: T, index: number) {
  if (column.cell) {
    return column.cell(item, index);
  }

  const type = column.type ?? "text";
  const rawValue = getNestedFieldValue(item, column.field);
  const fallback = column.fallback ?? "—";
  const baseFormattedValue = formatValueByType(rawValue, column.format);
  const formattedValue = column.valueFormatter
    ? column.valueFormatter(baseFormattedValue, item, index)
    : baseFormattedValue;

  switch (type) {
    case "date": {
      if (!formattedValue) return fallback;
      return formatDate(String(formattedValue));
    }
    case "dateTime": {
      if (!formattedValue) return fallback;
      return formatDateTime(String(formattedValue));
    }
    case "chain-date": {
      if (!formattedValue) return fallback;
      const parsed = new Date(String(formattedValue));
      if (Number.isNaN(parsed.getTime())) return String(formattedValue);
      return parsed
        .toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
        .replace(", ", ",");
    }
    case "status": {
      return (
        <StatusChip
          value={formattedValue as string | number | null | undefined}
          enum={column.statusEnum}
        />
      );
    }
    case "icon-text": {
      const label = String(formattedValue ?? fallback);
      const subValue = column.subField ? getNestedFieldValue(item, column.subField) : undefined;
      const content = (
        <div className="flex items-center gap-2 min-w-0">
          {column.icon}
          <div className="min-w-0">
            <p className="truncate">{label}</p>
            {subValue ? <p className="text-xs text-forest-420 truncate">{String(subValue)}</p> : null}
          </div>
        </div>
      );

      if (!column.onClick) return content;

      return (
        <button
          type="button"
          onClick={() => column.onClick?.(item, index)}
          className="cursor-pointer text-left w-max"
        >
          {content}
        </button>
      );
    }
    case "link": {
      const label = String(formattedValue ?? fallback);
      return (
        <button
          type="button"
          onClick={() => column.onClick?.(item, index)}
          className={cn(
            "cursor-pointer text-left truncate",
            column.onClick ? "text-forest-900 hover:text-primary" : "text-forest-900"
          )}
        >
          {label}
        </button>
      );
    }
    case "select": {
      const selected = column.isSelected?.(item, index) ?? false;
      return (
        <button
          type="button"
          onClick={() => column.onToggle?.(item, index)}
          className={cn(
            "cursor-pointer w-5 h-5 rounded border-2 flex items-center justify-center transition-all",
            selected
              ? "bg-primary text-white hover:bg-forest-850"
              : "border-ash-200 hover:border-forest-420"
          )}
          title={selected ? "Deselect" : "Select"}
        >
          {selected ? <Check className="w-3 h-3 text-white" /> : null}
        </button>
      );
    }
    case "button": {
      return (
        <button
          type="button"
          onClick={() => column.onClick?.(item, index)}
          className={cn(
            "cursor-pointer inline-flex items-center gap-2 px-2.5 py-1.5 rounded border border-forest-200 text-sm text-forest-830 hover:bg-forest-50",
            column.buttonClassName
          )}
        >
          {column.buttonIcon}
          <span>{column.buttonLabel ?? String(formattedValue ?? fallback)}</span>
        </button>
      );
    }
    case "actions": {
      return (
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          {column.actions?.map((action) => (
            <button
              key={action.label}
              type="button"
              className={cn("cursor-pointer p-1 rounded", action.className)}
              onClick={() => action.onClick(item, index)}
              title={action.label}
            >
              {action.icon ?? action.label}
            </button>
          ))}
        </div>
      );
    }
    case "text":
    default:
      return String(formattedValue ?? fallback);
  }
}

function renderSelectAllHeader(
  disabled: boolean,
  allSelected: boolean,
  partiallySelected: boolean,
  onToggle: () => void,
) {
  return (
    <button
      type="button"
      onClick={disabled ? undefined : onToggle}
      disabled={disabled}
      className={cn(
        "cursor-pointer w-5 h-5 rounded border-2 flex items-center justify-center transition-all",
        allSelected
          ? "bg-primary text-white hover:bg-forest-850"
          : partiallySelected
            ? "border-primary bg-primary/10 text-primary"
            : "border-ash-200 hover:border-forest-420",
        disabled ? "opacity-40 cursor-not-allowed" : null,
      )}
      title={allSelected ? "Deselect all" : "Select all"}
    >
      {allSelected ? (
        <Check className="w-3 h-3 text-white" />
      ) : partiallySelected ? (
        <span className="block w-2.5 h-0.5 rounded bg-primary" aria-hidden />
      ) : null}
    </button>
  );
}

const defaultRowsPerPageOptions = [5, 10, 20, 50] as const;

function RowActionMenu<T>({
  actions,
  item,
  index,
  onClose,
}: {
  actions: NonNullable<DataTableProps<T>["rowActions"]>;
  item: T;
  index: number;
  onClose: () => void;
}) {
  return (
    <div className="w-max bg-white border border-forest-200 rounded-lg shadow-lg overflow-hidden">
      {actions.map((action) => (
        <button
          key={action.label}
          type="button"
          disabled={action.disabled?.(item) ?? false}
          onClick={() => {
            action.onClick(item, index, onClose);
            if (action.closeOnClick !== false) onClose();
          }}
          className={cn(
            "cursor-pointer disabled:cursor-not-allowed w-full px-4 py-2.5 text-left text-sm text-forest-830 hover:bg-forest-50 disabled:opacity-50 flex items-center gap-2",
            action.className
          )}
        >
          {action.isLoading?.(item) ? <Loader2 className="w-4 h-4 animate-spin" /> : action.icon}
          {action.label}
        </button>
      ))}
    </div>
  );
}

// ─── Portal-based action menu ────────────────────────────────────────────────
// Renders into <body> so it is never clipped or constrained by the table's
// overflow/scroll context, and never pushes any layout.
function PortalActionMenu<T>({
  anchorRef,
  isOpen,
  actions,
  item,
  index,
  onClose,
}: {
  anchorRef: React.RefObject<HTMLButtonElement>;
  isOpen: boolean;
  actions: NonNullable<DataTableProps<T>["rowActions"]>;
  item: T;
  index: number;
  onClose: () => void;
}) {
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [style, setStyle] = React.useState<React.CSSProperties>({ visibility: "hidden" });

  // Position the menu relative to the anchor button using fixed coords
  React.useLayoutEffect(() => {
    if (!isOpen || !anchorRef.current) return;

    const rect = anchorRef.current.getBoundingClientRect();
    const MENU_EST_HEIGHT = 120; // conservative estimate before paint
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < MENU_EST_HEIGHT + 8;

    setStyle({
      position: "fixed",
      right: `${window.innerWidth - rect.right}px`,
      ...(openUpward
        ? { bottom: `${window.innerHeight - rect.top + 4}px` }
        : { top: `${rect.bottom + 4}px` }),
      zIndex: 9999,
      visibility: "visible",
    });

    // Re-check after paint with real menu height
    requestAnimationFrame(() => {
      if (!menuRef.current || !anchorRef.current) return;
      const realHeight = menuRef.current.offsetHeight;
      const r = anchorRef.current.getBoundingClientRect();
      const belowSpace = window.innerHeight - r.bottom;
      if (!openUpward && belowSpace < realHeight + 8) {
        setStyle((prev) => ({
          ...prev,
          top: undefined,
          bottom: `${window.innerHeight - r.top + 4}px`,
        }));
      }
    });
  }, [isOpen, anchorRef]);

  // Close on outside click
  React.useEffect(() => {
    if (!isOpen) return;
    const handle = (e: MouseEvent) => {
      if (
        !menuRef.current?.contains(e.target as Node) &&
        !anchorRef.current?.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [isOpen, onClose, anchorRef]);

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <div ref={menuRef} style={style}>
      <RowActionMenu<T>
        actions={actions}
        item={item}
        index={index}
        onClose={onClose}
      />
    </div>,
    document.body
  );
}

function renderHeaderValue<T>(
  column: DataTableColumn<T>,
  listingSort: DataTableListingSort,
  onSortClick: (sortKey: string) => void,
): React.ReactNode {
  const sortKey = column.field as string;
  const active = listingSort.sortBy === sortKey;
  const ArrowIcon =
    active
      ? listingSort.sort === SortEnum.ASC
        ? ArrowUp
        : ArrowDown
      : ArrowDown;
  const label = column.header;
  const ariaSort =
    !active || !listingSort.sort
      ? "none"
      : listingSort.sort === SortEnum.ASC
        ? "ascending"
        : "descending";

  return (
    <button
      type="button"
      className="cursor-pointer inline-flex items-center gap-1 text-left text-inherit font-inherit"
      onClick={() => onSortClick(sortKey)}
      aria-sort={ariaSort}
    >
      <span>{label}</span>
      <ArrowIcon
        className={cn(
          "w-3 h-3 shrink-0",
          active ? "text-forest-900" : "text-ash-300",
        )}
        aria-hidden
      />
    </button>
  );
}

// ─── DataTable ────────────────────────────────────────────────────────────────
function DataTable<T>({
  title,
  count,
  listingSort,
  selectedRowKeys,
  onSelectedRowKeysChange,
  columns,
  data,
  getRowKey,
  emptyState,
  actionButtons,
  gridClassName,
  actionsWidth = "32px",
  className = "h-[450px]",
  headerRowClassName,
  rowClassName,
  pagination,
  rowActions,
  actionsHeader,
  isLoading = false,
  inlineRowActions = false,
}: DataTableProps<T>) {
  const [openActionMenuKey, setOpenActionMenuKey] = React.useState<string | null>(null);
  const rows = data ?? [];

  const btnRefs = React.useRef<Map<string, React.RefObject<HTMLButtonElement>>>(new Map());
  const getOrCreateBtnRef = (key: string): React.RefObject<HTMLButtonElement> => {
    if (!btnRefs.current.has(key)) {
      btnRefs.current.set(key, React.createRef<HTMLButtonElement>());
    }
    return btnRefs.current.get(key)!;
  };

  const paginationStart = React.useMemo(
    () =>
      pagination
        ? Math.min((pagination.currentPage - 1) * pagination.itemsPerPage + 1, pagination.totalItems)
        : 0,
    [pagination]
  );
  const paginationEnd = React.useMemo(
    () =>
      pagination
        ? Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)
        : 0,
    [pagination]
  );
  const showPagination = Boolean(pagination && pagination.totalItems > 0);
  const hasRowActions = Boolean(rowActions && rowActions.length > 0);
  const hasManagedSelection = Boolean(selectedRowKeys && onSelectedRowKeysChange);

  const pageRowKeys = React.useMemo(
    () => rows.map((item, index) => String(getRowKey(item, index))),
    [rows, getRowKey],
  );
  const selectedCountOnPage = React.useMemo(() => {
    if (!selectedRowKeys) return 0;
    return pageRowKeys.filter((key) => selectedRowKeys.has(key)).length;
  }, [pageRowKeys, selectedRowKeys]);
  const allRowsSelectedOnPage = rows.length > 0 && selectedCountOnPage === rows.length;
  const partiallySelectedOnPage = selectedCountOnPage > 0 && !allRowsSelectedOnPage;

  const handleToggleSelectAll = React.useCallback(() => {
    if (!hasManagedSelection || !selectedRowKeys || !onSelectedRowKeysChange) return;
    const next = new Set(selectedRowKeys);
    if (allRowsSelectedOnPage) {
      pageRowKeys.forEach((key) => next.delete(key));
    } else {
      pageRowKeys.forEach((key) => next.add(key));
    }
    onSelectedRowKeysChange(next);
  }, [
    allRowsSelectedOnPage,
    hasManagedSelection,
    onSelectedRowKeysChange,
    pageRowKeys,
    selectedRowKeys,
  ]);

  const handleToggleRowSelection = 
    (item: T, index: number) => {
      if (!hasManagedSelection || !selectedRowKeys || !onSelectedRowKeysChange) {
        return;
      }
      const rowKey = String(getRowKey(item, index));
      const next = new Set(selectedRowKeys);
      if (next.has(rowKey)) {
        next.delete(rowKey);
      } else {
        next.add(rowKey);
      }
      onSelectedRowKeysChange(next);
    };

  const handleListingSortClick = React.useCallback(
    (sortKey: string) => {
      if (!listingSort) return;
      const { sortBy, sort, onChange } = listingSort;
      if (sortBy !== sortKey) {
        onChange({ sortBy: sortKey, sort: SortEnum.ASC });
      } else {
        onChange({
          sortBy: sortKey,
          sort:
            sort === SortEnum.ASC ? SortEnum.DESC : SortEnum.ASC,
        });
      }
    },
    [listingSort],
  );

  const autoGridStyle = React.useMemo(
    () =>
      !gridClassName
        ? {
          gridTemplateColumns: columns
            .map((col) => col.width ?? "1fr")
            .concat(hasRowActions ? [actionsWidth] : [])
            .join(" "),
        }
        : undefined,
    [gridClassName, columns, hasRowActions, actionsWidth]
  );

  React.useEffect(() => {
    if (rows.length === 0) {
      btnRefs.current.clear();
      return;
    }

    const currentKeys = new Set(rows.map((item, index) => String(getRowKey(item, index))));
    for (const key of btnRefs.current.keys()) {
      if (!currentKeys.has(key)) {
        btnRefs.current.delete(key);
      }
    }
  }, [rows, getRowKey]);

  return (
    <div className={cn("bg-white border border-forest-200 rounded-xl overflow-hidden flex flex-col", className)}>

      {/* Title bar — never scrolls */}
      <div className="px-4 py-3 border-b border-forest-130 flex items-center justify-between flex-shrink-0">
        <h3 className="text-lg font-semibold text-forest-900 w-full">{title}</h3>
        <div className="flex items-center gap-2 justify-end w-full">
        {typeof count === "number" && (
          <span className="px-2.5 py-0.5 rounded-full bg-forest-85 text-forest-540 text-xs font-semibold">
            {count}
          </span>
        )}
        {actionButtons && (
          <div className="flex items-center gap-2">
            {actionButtons?.map((button) => (
              <Button key={button.label} onClick={button.onClick} variant={button.variant} icon={button.icon} className={button.className}>{button.label}</Button>
            ))}
          </div>
        )}
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-x-auto overflow-y-auto">
        <div className="min-w-max">

          {/* Sticky column headers */}
          <div
            className={cn(
              "grid",
              gridClassName,
              "px-4 py-2.5 text-forest-450 text-xs font-semibold bg-forest-40 border-b border-forest-130 sticky top-0 z-10",
              headerRowClassName
            )}
            style={autoGridStyle}
          >
            {columns.map((column, index) => (
              <span
                key={`header-${index}`}
                className={cn("min-w-0 truncate", column.headerClassName)}
              >
                {column.type === "select" && hasManagedSelection
                  ? renderSelectAllHeader(
                    rows.length === 0,
                    allRowsSelectedOnPage,
                    partiallySelectedOnPage,
                    handleToggleSelectAll,
                  )
                  : listingSort && column.type === "dateTime" && column.field != null
                  ? renderHeaderValue(column, listingSort, handleListingSortClick)
                  : column.header}
              </span>
            ))}
            {hasRowActions && (
              <span className="justify-self-end text-right">{actionsHeader ?? ""}</span>
            )}
          </div>

          {/* Rows */}
          {isLoading ? (
            <Loader fullScreen={false} className="px-4 py-12 h-full" />
          ) : rows.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-forest-500 h-[350px] flex items-center justify-center">
              {emptyState ?? "No results found."}
            </div>
          ) : (
            rows.map((item, index) => {
              const rowKey = String(getRowKey(item, index));
              const btnRef = getOrCreateBtnRef(rowKey);

              return (
                <div
                  key={rowKey}
                  className={cn(
                    "grid",
                    gridClassName,
                    "items-center px-4 py-2.5 border-b border-forest-130",
                    resolveRowClassName(rowClassName, item, index)
                  )}
                  style={autoGridStyle}
                >
                  {columns.map((column, columnIndex) => (
                    <div
                      key={`${rowKey}-${columnIndex}`}
                      className={cn("min-w-0 overflow-hidden", getDefaultCellClass(column), column.className)}
                    >
                      {column.type === "select" && hasManagedSelection
                        ? renderColumnValue(
                          {
                            ...column,
                            isSelected: () => selectedRowKeys?.has(rowKey) ?? false,
                            onToggle: () => handleToggleRowSelection(item, index),
                          },
                          item,
                          index,
                        )
                        : renderColumnValue(column, item, index)}
                    </div>
                  ))}

                  {hasRowActions && (
                    <div className="justify-self-end relative">
                      <button
                        ref={btnRef}
                        type="button"
                        onClick={() =>
                          setOpenActionMenuKey((prev) => (prev === rowKey ? null : rowKey))
                        }
                        className="cursor-pointer text-forest-450 hover:text-forest-830"
                        aria-label="Open row actions"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {inlineRowActions ? (
                        openActionMenuKey === rowKey ? (
                          <div className="absolute right-0 top-full mt-1 z-20">
                            <RowActionMenu<T>
                              actions={rowActions!}
                              item={item}
                              index={index}
                              onClose={() => setOpenActionMenuKey(null)}
                            />
                          </div>
                        ) : null
                      ) : (
                        <PortalActionMenu<T>
                          anchorRef={btnRef}
                          isOpen={openActionMenuKey === rowKey}
                          actions={rowActions!}
                          item={item}
                          index={index}
                          onClose={() => setOpenActionMenuKey(null)}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}

        </div>
      </div>

      {/* Pagination — never scrolls */}
      {showPagination && pagination && (
        <div className="px-4 py-3 mt-auto flex items-center justify-between text-xs text-forest-420 flex-shrink-0 border-t border-forest-130">
          <div className="flex items-center gap-4">
            {pagination.onRowsPerPageChange && (
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <select
                  value={pagination.itemsPerPage}
                  onChange={(e) => pagination.onRowsPerPageChange?.(Number(e.target.value))}
                  className="border border-forest-200 rounded px-2 py-1 text-xs bg-white"
                >
                  {defaultRowsPerPageOptions.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <span className="text-sm text-forest-380">
              {pagination.summaryText
                ? pagination.summaryText(paginationStart, paginationEnd, pagination.totalItems)
                : `Showing ${paginationStart}-${paginationEnd} of ${pagination.totalItems}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => pagination.onPageChange(Math.max(1, pagination.currentPage - 1))}
              disabled={pagination.currentPage === 1}
              className={cn(
                "cursor-pointer text-sm font-medium px-3 py-1.5 text-forest-380 hover:text-forest-830",
                pagination.currentPage === 1 ? "opacity-40 cursor-not-allowed" : null
              )}
            >
              &lt; Previous
            </button>

            {getVisiblePages(pagination.totalPages).map((page, idx) => {
              if (page === "ellipsis") {
                return <span key={`ellipsis-${idx}`} className="px-1 text-forest-450 select-none">...</span>;
              }
              return (
                <button
                  key={page}
                  onClick={() => pagination.onPageChange(page)}
                  className={cn(
                    "cursor-pointer text-sm font-medium min-w-[2rem] px-3 py-1.5 rounded",
                    page === pagination.currentPage
                      ? "bg-forest-50 text-forest-830"
                      : "text-forest-380 hover:text-forest-830"
                  )}
                >
                  {page}
                </button>
              );
            })}

            <button
              onClick={() =>
                pagination.onPageChange(Math.min(pagination.totalPages, pagination.currentPage + 1))
              }
              disabled={pagination.currentPage === pagination.totalPages}
              className={cn(
                "cursor-pointer text-sm font-medium px-3 py-1.5 text-forest-380 hover:text-forest-830",
                pagination.currentPage === pagination.totalPages ? "opacity-40 cursor-not-allowed" : null
              )}
            >
              Next &gt;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;