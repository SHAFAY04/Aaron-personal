import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { FieldType, FormField, FormFieldComponent, generateSchema } from "@/components/common";

interface RegenerateSwotDialogProps {
  open: boolean;
  isGenerating?: boolean;
  onClose: () => void;
  onRegenerate: (instructions: string) => void;
}

const instructionsField: FormField = {
  name: "instructions",
  label: "Instructions",
  type: FieldType.TEXTAREA,
  placeholder: "Focus on investment potential, market risks, etc.",
  rows: 5,
  required: true,
};

const RegenerateSwotDialog = ({
  open,
  isGenerating = false,
  onClose,
  onRegenerate,
}: RegenerateSwotDialogProps) => {
  const schema = generateSchema([instructionsField]);
  const { control, handleSubmit, reset, formState: { errors, isValid } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { instructions: "" },
  });


  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = (data: { instructions: string }) => {
    onRegenerate(data.instructions);
    reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(val) => !val && handleClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-base text-forest-900">
            Regenerate SWOT Analysis
          </DialogTitle>
          <DialogDescription className="text-ash-600">
            Add any specific instructions or focus areas for the regeneration.
          </DialogDescription>
        </DialogHeader>

        <FormFieldComponent
          field={instructionsField}
          control={control}
          errors={errors}
        />

        <DialogFooter className="mt-2">
          <Button onClick={handleClose} variant="outline" size="sm">
            Cancel
          </Button>
          <Button onClick={handleSubmit(onSubmit)} disabled={isGenerating || !isValid} size="sm">
            {isGenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Regenerating...
              </>
            ) : (
              "Generate"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default RegenerateSwotDialog;