import { CheckCircle2, Edit2, Plus, Trash2 } from 'lucide-react';
import type {
  ConflictingField,
  ConflictSource,
  ConflictValue,
  TransactionRecord,
} from '@/types';
import { Button } from '@/components/ui';
import { EMPTY_CHAIN_ROW, getTransactionCellText, humanizeKey } from '@/lib/helper';
import ReferenceChip from '../propertyDetailTab/ReferenceChip';

type ChainRow = Record<string, unknown>;

const getChainColumnKeys = (
  rows: ChainRow[],
  fallbackKeys: string[] = [],
) => {
  const keySet = new Set<string>(fallbackKeys);
  rows.forEach((row) => Object.keys(row).forEach((key) => keySet.add(key)));
  return Array.from(keySet);
};

const hasRenderableValue = (value: ConflictValue) => {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  return String(value).trim().length > 0;
};

interface ConflictValueCardProps {
  title: string;
  value: ConflictValue;
  source: ConflictSource;
  conflict: ConflictingField;
  isSelected: boolean;
  isChainConflict: boolean;
  chainRows: TransactionRecord[] | null;
  editedText: string;
  isEditingText: boolean;
  isModified?: boolean;
  tagLabel?: string;
  onSelect: () => void;
  referenceLink?: string;
  onStartEditText: () => void;
  onStopEditText: () => void;
  onEditTextChange: (value: string) => void;
  onOpenChainDialog: (params: {
    mode: 'add' | 'edit';
    fieldName: string;
    source: ConflictSource;
    rowIndex: number | null;
    rowData: TransactionRecord;
    allRows: TransactionRecord[];
  }) => void;
  onDeleteChainRow?: (params: {
    fieldName: string;
    source: ConflictSource;
    rowIndex: number;
    rowData: TransactionRecord;
    allRows: TransactionRecord[];
  }) => void;
}

export default function ConflictValueCard({
  title,
  value,
  source,
  conflict,
  isSelected,
  isChainConflict,
  chainRows,
  editedText,
  isEditingText,
  isModified = false,
  tagLabel,
  onSelect,
  referenceLink,
  onStartEditText,
  onStopEditText,
  onEditTextChange,
  onOpenChainDialog,
  onDeleteChainRow,
}: ConflictValueCardProps) {
  const chainColumnKeys =
    isChainConflict && chainRows
      ? getChainColumnKeys(chainRows as unknown as ChainRow[])
      : [];
  const normalizedSource = String(source ?? '').trim().toLowerCase();
  const normalizedTitle = String(title ?? '').trim().toLowerCase();
  const normalizedTag = String(tagLabel ?? '').trim().toLowerCase();
  const showModifiedChip = isModified || normalizedSource === 'modified' || normalizedTitle === 'modified' || normalizedTag === 'modified';
  const hasValue = hasRenderableValue(value);
  const showNoChainOfTitle = isChainConflict && !hasValue;

  return (
    <div
      className={`group h-full flex flex-col border rounded-lg p-4 transition-all cursor-pointer ${
        isSelected
          ? 'border-forest-420 bg-forest-50 ring-2 ring-forest-420'
          : 'border-forest-150 hover:border-forest-420'
      }`}
      onClick={() => hasValue && onSelect()}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2 w-full">
          <div className="flex items-center gap-2 w-full min-w-0">
            <h4 className="text-xs font-semibold text-forest-420 uppercase tracking-wide">
              {title}
            </h4>
          </div>
          <div className="flex items-center gap-1 justify-end w-full">
            {!isChainConflict && !isEditingText && (
              <Button
                variant="ghost"
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1"
                onClick={() => {
                  onStartEditText();
                }}
              >
                <Edit2 className="w-4 h-4 text-forest-420" />
              </Button>
            )}
            <ReferenceChip
              label={showModifiedChip ? 'Modified' : tagLabel}
              link={showModifiedChip ? undefined : referenceLink}
            />
          {isSelected && (
              <CheckCircle2 className="w-4 h-4 text-forest-420" />
            )}
          </div>
        </div>
      </div>

      {hasValue ? (
        <>
          {chainRows ? (
            <div
              className="border border-forest-150 rounded overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-3 py-2 border-b border-forest-150 bg-forest-20 flex items-center justify-between">
                <p className="text-[11px] font-semibold text-forest-420 uppercase tracking-wide">
                  Chain Of Title Rows
                </p>
                <Button
                  variant="ghost"
                  className="px-2 py-1 h-auto"
                  onClick={() =>
                    onOpenChainDialog({
                      mode: 'add',
                      fieldName: conflict.field,
                      source,
                      rowIndex: null,
                      rowData: { ...EMPTY_CHAIN_ROW },
                      allRows: chainRows,
                    })
                  }
                >
                  <Plus className="w-3 h-3" />
                </Button>
              </div>
              <div className="h-max overflow-auto">
                <div className="min-w-245">
                  <div
                    className="grid gap-2 px-3 py-2 bg-forest-20 text-[11px] font-semibold text-forest-420 uppercase tracking-wide"
                    style={{
                      gridTemplateColumns: `repeat(${Math.max(chainColumnKeys.length, 1)}, minmax(120px, 1fr)) 36px`,
                    }}
                  >
                    {chainColumnKeys.map((key) => (
                      <span key={key}>{humanizeKey(key)}</span>
                    ))}
                    <span className="text-right">&nbsp;</span>
                  </div>
                  <div className="divide-y divide-forest-150">
                    {chainRows.map((row, index) => (
                      <div
                        key={`chain-row-${index}`}
                        className="group grid gap-2 px-3 py-2"
                        style={{
                          gridTemplateColumns: `repeat(${Math.max(chainColumnKeys.length, 1)}, minmax(120px, 1fr)) 36px`,
                        }}
                      >
                        {chainColumnKeys.map((key) => (
                          <span
                            key={`${key}-${index}`}
                            className="text-xs text-forest-830 py-1 whitespace-normal wrap-break-word leading-snug"
                          >
                            {getTransactionCellText((row as unknown as ChainRow)[key]) || '-'}
                          </span>
                        ))}
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenChainDialog({
                                mode: 'edit',
                                fieldName: conflict.field,
                                source,
                                rowIndex: index,
                                rowData: row,
                                allRows: chainRows,
                              })
                            }
                          >
                            <Edit2 className="w-3.5 h-3.5 text-forest-420" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onDeleteChainRow?.({
                                fieldName: conflict.field,
                                source,
                                rowIndex: index,
                                rowData: row,
                                allRows: chainRows,
                              })
                            }
                          >
                            <Trash2 className="w-3.5 h-3.5 text-danger-600" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : isEditingText ? (
            <div className="flex-1" onClick={(e) => e.stopPropagation()}>
              <textarea
                className="w-full rounded border border-forest-150 px-3 py-2 text-sm text-forest-830 font-medium min-h-25"
                value={editedText}
                onChange={(e) => onEditTextChange(e.target.value)}
              />
              <div className="mt-2 flex justify-end">
                <Button
                  variant="outline"
                  className="px-3 py-1 text-xs"
                  onClick={onStopEditText}
                >
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-forest-830 font-medium mb-2 flex-1">
              {editedText || '-'}
            </p>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center py-6">
          <p className="text-xs text-forest-420 mb-2">
            {showNoChainOfTitle
              ? 'No chain of title found'
              : 'No value available'}
          </p>
        </div>
      )}
    </div>
  );
}
