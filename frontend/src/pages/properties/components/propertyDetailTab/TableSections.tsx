import type { PropertyFieldSection, TransactionRecord } from '@/types';
import { ChevronRight, Edit2, LinkIcon, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { DataTable } from '@/components/common';
import { CHAIN_COLUMNS } from '@/constants/constants';
import { EMPTY_CHAIN_ROW, getTransactionCellText, hasMeaningfulChainRow } from '@/lib/helper';
import CollapsibleTableWrapper from './CollapsibleTableWrapper';
import SearchHighlight from './SearchHighlight';
import ReferenceChip from './ReferenceChip';

// ── Dynamic Table Section ─────────────────────────────────────────────

export function DynamicTableSection({
  section,
  query,
  onDeleteSection,
  onOpenDialog,
  withinSourceGroup = false,
  showChevronPrefix = false,
  hideSectionHeader = false,
}: {
  section: PropertyFieldSection;
  query: string;
  onDeleteSection?: (sectionId: string) => void;
  onOpenDialog: (type: string, data?: any) => void;
  withinSourceGroup?: boolean;
  showChevronPrefix?: boolean;
  hideSectionHeader?: boolean;
}) {
  const rows = (section.tableData ?? []) as Record<string, string>[];

  if (query) {
    const hasMatch =
      rows.some((row) =>
        Object.values(row).some((v) =>
          (v ?? '').toLowerCase().includes(query),
        ),
      ) || section.name.toLowerCase().includes(query);
    if (!hasMatch) return null;
  }

  const columnKeys = Array.from(
    new Set(rows.flatMap((r) => Object.keys(r))),
  ).sort((a, b) => a.localeCompare(b));

  const columns = [
    ...columnKeys.map((columnKey) => ({
      header: columnKey
        .replace(/([A-Z])/g, ' $1')
        .replace(/[_-]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^./, (char) => char.toUpperCase()),
      field: columnKey,
      type: 'text' as const,
      fallback: '—',
      className: 'text-xs text-forest-830 px-1.5 py-0.5 whitespace-normal break-words leading-snug',
    })),
    {
      header: 'Actions',
      width: 'max-content',
      type: 'actions' as const,
      actions: [
        {
          label: 'Edit row',
          icon: <Edit2 className="w-3.5 h-3.5 text-forest-420" />,
          onClick: (_row: any, index: number) =>
            onOpenDialog('dynamicTableRow', {
              mode: 'edit',
              sectionId: section.id,
              sectionName: section.name,
              columns: columnKeys,
              index,
              row: rows[index] ?? {},
            }),
        },
        {
          label: 'Delete row',
          icon: <Trash2 className="w-3.5 h-3.5 text-danger-600" />,
          onClick: (_row: any, index: number) =>
            onOpenDialog('deleteRow', { sectionId: section.id, index }),
        },
      ],
      className: 'justify-end',
      headerClassName: 'text-right',
    },
  ];

  return (
    <div id={`section-${section.id}`} className={withinSourceGroup ? "mt-4" : "mt-10"}>
      {section.sourceDisplayName && (
        <h2 className="text-lg font-bold text-forest-830 mb-3">
          {section.sourceDisplayName}
        </h2>
      )}
      {section.sourceGroupName && (
        <div className="flex items-center gap-2 mb-3">
          <h3 className="text-base font-semibold text-forest-830">
            <SearchHighlight text={section.sourceGroupName} query={query} />
          </h3>
          {section.sourceGroupReference?.link && (
            <a
              href={section.sourceGroupReference.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-forest-420 hover:text-primary transition-colors"
            >
              <LinkIcon className="w-4 h-4" />
            </a>
          )}
          <ReferenceChip
            label={section.sourceGroupReference?.chip}
            link={section.sourceGroupReference?.link}
            isRoot
          />
        </div>
      )}
      {!withinSourceGroup && <div className="border-t border-ash-150/80 mb-8" />}
      <div className="flex justify-between items-center mt-6 mb-3">
        <div className="flex items-center gap-3">
          {!hideSectionHeader && (
            <>
              {showChevronPrefix && <ChevronRight className="w-4 h-4 text-forest-420" />}
              {!showChevronPrefix && <div className="w-1 h-5 rounded-full bg-primary" />}
              <h3 className="text-[15px] font-bold text-forest-830 tracking-tight">
                <SearchHighlight text={section.name} query={query} />
              </h3>
              {section.isModified ? (
                <ReferenceChip label="Modified" />
              ) : (
                <ReferenceChip
                  label={section.reference?.chip}
                  link={section.reference?.link}
                />
              )}
              <span className="text-xs text-forest-420 font-medium">
                {rows.length} {rows.length === 1 ? 'row' : 'rows'}
              </span>
            </>
          )}
          {hideSectionHeader && (
            <span className="text-xs text-forest-420 font-medium">
              {rows.length} {rows.length === 1 ? 'row' : 'rows'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 justify-end">
          <Button
            variant="primary"
            onClick={() =>
              onOpenDialog('dynamicTableRow', {
                mode: 'add',
                sectionId: section.id,
                sectionName: section.name,
                columns: columnKeys,
                row: Object.fromEntries(columnKeys.map((key) => [key, ''])),
              })
            }
            className="p-2 rounded"
            title="Add new row"
          >
            <Plus className="w-4 h-4 text-white" />
            <h2 className="text-sm font-medium text-white">Add New Row</h2>
          </Button>
          {onDeleteSection && (
            <Button
              variant="ghost"
              onClick={() =>
                onOpenDialog('deleteSection', {
                  id: section.id,
                  name: section.name,
                })
              }
              className="p-2 rounded border border-danger-600 text-danger-600 hover:bg-danger-500/10"
              title="Delete table"
            >
              <Trash2 className="w-4 h-4" />
              <p>Delete Table</p>
            </Button>
          )}
        </div>
      </div>
      <CollapsibleTableWrapper
        title=""
        totalRows={rows.length}
        data={rows}
        renderTable={(visibleRows) => (
          <DataTable
            title=""
            data={visibleRows}
            columns={columns}
            getRowKey={(_, idx) => `${section.id}-${idx}`}
            className="h-max"
            rowClassName="items-center px-4 py-3 border-b border-forest-30 last:border-b-0"
            emptyState={`No ${section.name.toLowerCase()} records found`}
          />
        )}
      />
    </div>
  );
}

// ── Chain of Title Section ────────────────────────────────────────────

export function ChainOfTitleSection({
  section,
  query,
  onDeleteSection,
  onOpenDialog,
  withinSourceGroup = false,
  showChevronPrefix = false,
  hideSectionHeader = false,
}: {
  section: PropertyFieldSection;
  query: string;
  onDeleteSection?: (sectionId: string) => void;
  onOpenDialog: (type: string, data?: any) => void;
  withinSourceGroup?: boolean;
  showChevronPrefix?: boolean;
  hideSectionHeader?: boolean;
}) {
  const tableData = section.tableData ?? [];
  const chainRows = tableData as TransactionRecord[];

  const isChainOfTitleSection =
    section.dataPath === "chainOfTitle" ||
    section.name.toLowerCase().includes("chain of title") ||
    section.id.toLowerCase().includes("chain-of-title");

  if (isChainOfTitleSection) {
    if (chainRows.length === 0) return null;
    if (!chainRows.some((row) => hasMeaningfulChainRow(row))) return null;
  }

  if (query) {
    const hasMatch =
      chainRows.some((row) =>
        Object.values(row).some((v) =>
          getTransactionCellText(v).toLowerCase().includes(query),
        ),
      ) || section.name.toLowerCase().includes(query);
    if (!hasMatch) return null;
  }

  const hasRowDiffs =
    JSON.stringify(section.tableData ?? []) !==
    JSON.stringify(section.originalTableData ?? section.tableData ?? []);
  const shouldShowModifiedChip =
    String(section.reference?.chip ?? "").trim().toLowerCase() === "modified" ||
    Boolean(section.isModified);

  const columns = [
    ...CHAIN_COLUMNS.map(({ header, key }) => ({
      header,
      width: '0.9fr',
      field: key,
      type: key === 'date' ? ('chain-date' as const) : ('text' as const),
      fallback: '—',
      valueFormatter: (value: unknown) => {
        const text = getTransactionCellText(value).trim();
        return text || '—';
      },
      className: 'text-forest-830 whitespace-normal break-words leading-snug',
    })),
    {
      header: 'Actions',
      width: 'max-content',
      type: 'actions' as const,
      actions: [
        {
          label: 'Edit row',
          icon: <Edit2 className="w-3.5 h-3.5 text-forest-420" />,
          onClick: (_row: TransactionRecord, index: number) =>
            onOpenDialog('chainOfTitle', {
              mode: 'edit',
              sectionId: section.id,
              index,
              row: chainRows[index] ?? EMPTY_CHAIN_ROW,
            }),
        },
        {
          label: 'Delete row',
          icon: <Trash2 className="w-3.5 h-3.5 text-danger-600" />,
          onClick: (_row: TransactionRecord, index: number) =>
            onOpenDialog('deleteRow', { sectionId: section.id, index }),
        },
      ],
      className: 'justify-end',
      headerClassName: 'text-right',
    },
  ];

  return (
    <div id={`section-${section.id}`} className={withinSourceGroup ? "mt-4" : "mt-10"}>
      {!withinSourceGroup && <div className="border-t border-ash-150/80 mb-8" />}
      <div className="flex justify-between items-center mb-5">
        <div className="flex items-center gap-3">
          {!hideSectionHeader && (
            <>
              {showChevronPrefix && <ChevronRight className="w-4 h-4 text-forest-420" />}
              {!showChevronPrefix && <div className="w-1 h-5 rounded-full bg-primary" />}
              <h3 className="text-[15px] font-bold text-forest-830 tracking-tight">
                <SearchHighlight text={section.name} query={query} />
              </h3>
              {shouldShowModifiedChip ? (
                <ReferenceChip label="Modified" />
              ) : (
                <ReferenceChip
                  label={section.reference?.chip}
                  link={section.reference?.link}
                />
              )}
            </>
          )}
        </div>
        <div className="flex items-center gap-2 justify-end">
          <Button
            variant="primary"
            onClick={() =>
              onOpenDialog('chainOfTitle', {
                mode: 'add',
                sectionId: section.id,
                row: EMPTY_CHAIN_ROW,
              })
            }
            className="p-2 rounded"
            title="Add new row"
          >
            <Plus className="w-4 h-4 text-white" />
            <h2 className="text-sm font-medium text-white">Add New Row</h2>
          </Button>
          {onDeleteSection && (
            <Button
              variant="ghost"
              onClick={() =>
                onOpenDialog('deleteSection', {
                  id: section.id,
                  name: section.name,
                })
              }
              className="p-2 rounded border border-danger-600 text-danger-600 hover:bg-danger-500/10"
              title="Delete table"
            >
              <Trash2 className="w-4 h-4" />
              <p>Delete Table</p>
            </Button>
          )}
        </div>
      </div>
      <div className="mb-6">
        <DataTable
          title=""
          data={chainRows}
          columns={columns}
          getRowKey={(_, idx) => `${section.id}-${idx}`}
          className="h-max"
          rowClassName="items-center px-3 py-2 border-b border-forest-30 last:border-b-0 text-sm"
          emptyState={`No ${section.name.toLowerCase()} records found`}
        />
      </div>
    </div>
  );
}
