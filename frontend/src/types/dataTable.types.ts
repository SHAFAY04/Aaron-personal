import { LucideIcon } from 'lucide-react';
import type { SortEnum } from '@/constants/enums';
import type {
  StatusEnumMap,
  StatusEnumValue,
  StatusVariant,
} from '../components/common/StatusChip';

export type { StatusEnumMap, StatusEnumValue, StatusVariant };

export type RowClassName<T> = string | ((item: T, index: number) => string);

export type DataTableColumnType =
  | 'text'
  | 'date'
  | 'dateTime'
  | 'chain-date'
  | 'status'
  | 'icon-text'
  | 'link'
  | 'select'
  | 'button'
  | 'actions';

export type DataTableValueFormat =
  | 'none'
  | 'uppercase'
  | 'number'
  | 'integer'
  | 'currency'
  | 'currency-0'
  | 'currency-2'
  | 'size-kb';

export type DataTableInlineAction<T> = {
  label: string;
  icon?: React.ReactNode;
  className?: string;
  onClick: (item: T, index: number) => void;
};

export type DataTableListingSortState = {
  sortBy?: string;
  sort?: SortEnum;
};

export type DataTableListingSort = DataTableListingSortState & {
  onChange: (next: DataTableListingSortState) => void;
};

export type DataTableColumn<T> = {
  header: React.ReactNode;
  /** API field key for listing sort; sort UI renders when DataTable receives `listingSort`. */
  field?: keyof T | string;
  type?: DataTableColumnType;
  fallback?: React.ReactNode;
  format?: DataTableValueFormat;
  statusEnum?: StatusEnumMap;
  icon?: React.ReactNode;
  onClick?: (item: T, index: number) => void;
  subField?: keyof T | string;
  valueFormatter?: (value: unknown, item: T, index: number) => React.ReactNode;
  isSelected?: (item: T, index: number) => boolean;
  onToggle?: (item: T, index: number) => void;
  buttonLabel?: string;
  buttonIcon?: React.ReactNode;
  buttonClassName?: string;
  actions?: DataTableInlineAction<T>[];
  // Deprecated: kept temporarily for backwards compatibility.
  cell?: (item: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
  width?: string;
};

export type DataTableRowAction<T> = {
  label: string;
  onClick: (item: T, index: number, closeMenu?: () => void) => void;
  disabled?: (item: T) => boolean;
  icon?: React.ReactNode;
  isLoading?: (item: T) => boolean;
  className?: string;
  closeOnClick?: boolean;
};

export type DataTablePagination = {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange?: (rows: number) => void;
  summaryText?: (start: number, end: number, total: number) => React.ReactNode;
};

export type DataTableProps<T> = {
  title: React.ReactNode;
  count?: number;
  /** Server-backed sort: toggle logic lives in DataTable; parent syncs query payload via `onChange`. */
  listingSort?: DataTableListingSort;
  /** Optional managed row selection state used by `type: "select"` columns. */
  selectedRowKeys?: Set<string>;
  /** Optional managed row selection callback used by `type: "select"` columns. */
  onSelectedRowKeysChange?: (next: Set<string>) => void;
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (item: T, index: number) => React.Key;
  actionButtons?: {
    label: string;
    onClick: () => void;
    variant?: "primary" | "secondary" | "outline" | "danger" | "success" | "ghost";
    icon?: LucideIcon;
    className?: string;
  }[];
  emptyState?: React.ReactNode;
  gridClassName?: string;
  actionsWidth?: string;
  className?: string;
  headerRowClassName?: string;
  rowClassName?: RowClassName<T>;
  pagination?: DataTablePagination;
  rowActions?: DataTableRowAction<T>[];
  actionsHeader?: React.ReactNode;
  isLoading?: boolean;
  inlineRowActions?: boolean;
};
