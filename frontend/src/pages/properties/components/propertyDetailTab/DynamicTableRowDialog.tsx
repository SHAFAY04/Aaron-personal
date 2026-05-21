import { useEffect, useMemo } from 'react';
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui";
import { FormFieldComponent, FieldType, generateSchema } from '@/components/common';
import type { FormField } from '@/components/common';
import { useForm, Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

interface DynamicTableRowDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "edit";
  rowData: Record<string, unknown>;
  columns: string[];
  sectionName?: string;
  onSave: (data: Record<string, string>) => void;
}

const humanizeColumnKey = (key: string) =>
  key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, (char) => char.toUpperCase());

export default function DynamicTableRowDialog({
  open,
  onOpenChange,
  mode,
  rowData,
  columns,
  sectionName,
  onSave,
}: DynamicTableRowDialogProps) {
  const fields: FormField[] = useMemo(
    () =>
      columns.map((columnKey) => {
        const label = humanizeColumnKey(columnKey);
        return {
          name: columnKey,
          label,
          type: FieldType.TEXT,
          placeholder: `Enter ${label.toLowerCase()}`,
          required: false,
        };
      }),
    [columns],
  );

  const normalizedRowData = useMemo(
    () =>
      columns.reduce<Record<string, string>>((acc, key) => {
        const raw = rowData?.[key];
        acc[key] = raw == null ? '' : String(raw);
        return acc;
      }, {}),
    [columns, rowData],
  );

  const schema = generateSchema(fields);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Record<string, string>>({
    defaultValues: normalizedRowData,
    resolver: zodResolver(schema) as unknown as Resolver<Record<string, string>>,
  });

  useEffect(() => {
    if (open) {
      reset(normalizedRowData);
    }
  }, [open, normalizedRowData, reset]);

  const handleSave = handleSubmit((data) => {
    onSave({ ...normalizedRowData, ...data });
  });

  const title = sectionName
    ? mode === "add"
      ? `Add ${sectionName} Row`
      : `Edit ${sectionName} Row`
    : mode === "add"
      ? "Add Table Row"
      : "Edit Table Row";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-ash-600 mb-4">{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fields.length === 0 ? (
            <p className="text-sm text-forest-420 md:col-span-2">
              This table has no editable columns.
            </p>
          ) : (
            fields.map((field) => (
              <FormFieldComponent
                key={field.name}
                field={field}
                control={control}
                errors={errors}
              />
            ))
          )}
          <DialogFooter className="mt-4 md:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={fields.length === 0}>
              {mode === "add" ? "Add Row" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
