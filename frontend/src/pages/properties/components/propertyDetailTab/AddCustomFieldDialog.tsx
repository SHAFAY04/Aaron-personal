import {Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle} from "@/components/ui";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormFieldComponent, generateSchema, FieldType } from "@/components/common";
import type { FormField } from "@/components/common";

interface CustomFieldData {
  label: string;
  value: string;
  section: string;
  customFieldId?: number;
  isCustomField?: boolean;
}

interface Section {
  id: string;
  name: string;
}

interface AddCustomFieldDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CustomFieldData) => void;
  customFieldData: CustomFieldData;
  availableSections: Section[];
  isLoading?: boolean;
}

export default function AddCustomFieldDialog ({
  isOpen,
  onClose,
  onSave,
  customFieldData,
  availableSections,
  isLoading,
}: AddCustomFieldDialogProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isExistingCustomField = !!customFieldData.customFieldId;
  const filteredAvailableSections = availableSections.filter((section) => {
    const id = String(section.id ?? '').trim().toLowerCase();
    const name = String(section.name ?? '').trim().toLowerCase();

    if (id === 'last-transaction-details' || id === 'chain-of-title') return false;
    if (name.includes('last transaction details')) return false;

    return true;
  });

  const formFields: FormField[] = [
      {
        name: "label",
        label: "Field Name / Label",
        type: FieldType.TEXT,
        placeholder: "e.g., Building Class",
        required: true,
        disabled: isExistingCustomField,
        validation: z.string().min(1, "Field name is required"),
      },
      {
        name: "value",
        label: "Value / Description",
        type: FieldType.TEXT,
        placeholder: "e.g., Class A",
        validation: z.string(),
      },
      {
        name: "section",
        label: "Add to Section",
        type: FieldType.SELECT,
        placeholder: "Select a section...",
        required: true,
        options: filteredAvailableSections.map((s) => ({ value: s.id, label: s.name })),
        validation: z.string().min(1, "Section is required"),
      },
    ];

  const schema = generateSchema(formFields);

  const { control, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: customFieldData, resolver: zodResolver(schema)});

  useEffect(() => {
    if (isOpen) {
      reset(customFieldData);
    }
  }, [isOpen, customFieldData, reset]);

  const handleClose = () => {
    onClose();
  };

  const handleFormSubmit = (data: CustomFieldData) => {
      onSave({
        ...data,
        customFieldId: customFieldData.customFieldId,
        isCustomField: customFieldData.isCustomField,
      });
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          handleClose();
        }
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-ash-950">
            {isExistingCustomField
              ? `Add ${customFieldData.label}`
              : "Create Custom Field"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          {formFields.map((field) => (
            <FormFieldComponent
              key={field.name}
              field={field}
              control={control}
              errors={errors}
              showPassword={showPassword}
              togglePassword={() => setShowPassword(!showPassword)}
            />
          ))}

          <DialogFooter className="flex gap-2 justify-end pt-4">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-primary hover:bg-primary/90"
              isLoading={isLoading}
            >
              Add Field
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};