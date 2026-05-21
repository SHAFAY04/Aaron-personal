import { useEffect, useMemo } from 'react';
import { TransactionRecord } from "@/types";
import { getTransactionCellText } from '@/lib/helper';
import {Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui";
import { FormFieldComponent, FieldType, generateSchema } from '@/components/common';
import type { FormField } from '@/components/common';
import { useForm, Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

interface ChainOfTitleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "edit";
  rowData: TransactionRecord;
  onSave: (data: TransactionRecord) => void;
}

export default function ChainOfTitleDialog ({
  open,
  onOpenChange,
  mode,
  rowData,
  onSave,
}: ChainOfTitleDialogProps) {

  const normalizedRowData: TransactionRecord = useMemo(() => ({
    date: getTransactionCellText(rowData.date),
    transactionType: getTransactionCellText(rowData.transactionType),
    price: getTransactionCellText(rowData.price),
    pricePerSF: getTransactionCellText(rowData.pricePerSF),
    seller: getTransactionCellText(rowData.seller),
    buyer: getTransactionCellText(rowData.buyer),
    instrument: getTransactionCellText(rowData.instrument),
    source: getTransactionCellText(rowData.source),
    purchaseMethod: getTransactionCellText(rowData.purchaseMethod),
  }), [
    rowData.date,
    rowData.transactionType,
    rowData.price,
    rowData.pricePerSF,
    rowData.seller,
    rowData.buyer,
    rowData.instrument,
    rowData.source,
    rowData.purchaseMethod,
  ]);

  const fields: FormField[] = [
      {
        name: "date",
        label: "Date",
        type: FieldType.DATE,
        placeholder: "Select date",
        required: mode === "add",
      },
      {
        name: "transactionType",
        label: "Transaction Type",
        type: FieldType.TEXT,
        placeholder: "e.g., Sale, Transfer, Mortgage",
        required: mode === "add",
      },
      {
        name: "price",
        label: "Price",
        type: FieldType.TEXT,
        placeholder: "Enter sale price",
        required: mode === "add",
      },
      {
        name: "pricePerSF",
        label: "Price Per SF",
        type: FieldType.TEXT,
        placeholder: "Enter price per square foot",
        required: mode === "add",
      },
      {
        name: "seller",
        label: "Seller",
        type: FieldType.TEXT,
        placeholder: "Enter seller name",
        required: mode === "add",
      },
      {
        name: "buyer",
        label: "Buyer",
        type: FieldType.TEXT,
        placeholder: "Enter buyer name",
        required: mode === "add",
      },
      {
        name: "instrument",
        label: "Instrument",
        type: FieldType.TEXT,
        placeholder: "e.g., Warranty Deed, Quit Claim",
        required: mode === "add",
      },
      {
        name: "source",
        label: "Source",
        type: FieldType.TEXT,
        placeholder: "e.g., Doc#, Reference",
        required: mode === "add",
      },
      {
        name: "purchaseMethod",
        label: "Purchase Method",
        type: FieldType.TEXT,
        placeholder: "e.g., MLS, Direct Sale, Auction",
        required: mode === "add",
      },
  ];

  const schema = generateSchema(fields);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TransactionRecord>({
    defaultValues: normalizedRowData,
    resolver: zodResolver(schema) as unknown as Resolver<TransactionRecord>,
  });

  useEffect(() => {
    if (open) {
      reset(normalizedRowData);
    }
  }, [open, normalizedRowData, reset]);

  const handleSave = handleSubmit((data: TransactionRecord) => {
    onSave(data);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-ash-600 mb-4">
            {mode === "add" ? "Add Chain of Title Row" : "Edit Chain of Title"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fields.map((field) => (
            <FormFieldComponent
              key={field.name}
              field={field}
              control={control}
              errors={errors}
            />
          ))}
          <DialogFooter className="mt-4 md:col-span-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
            >
              {mode === "add" ? "Add Row" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};