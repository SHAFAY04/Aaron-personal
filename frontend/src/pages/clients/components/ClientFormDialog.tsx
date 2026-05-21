import { FieldType } from "@/components/common";
import type { FormField } from "@/components/common";
import { ConfirmDialog } from "@/components/ui";
import { useCreateClient, useUpdateClient } from "@/modules/clients";
import { UserPlus, Pencil } from "lucide-react";
import { toast } from "react-toastify";

interface ClientFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "edit";
  client?: { id: number; name: string; email: string } | null;
  onSuccess?: () => void;
}

const ClientFormDialog = ({
  open,
  onOpenChange,
  mode,
  client,
  onSuccess,
}: ClientFormDialogProps) => {
  const { mutate: createClient, isPending: isCreating } = useCreateClient();
  const { mutate: updateClient, isPending: isUpdating } = useUpdateClient();

  const isLoading = isCreating || isUpdating;

  const fields: FormField[] = [
    {
      name: "name",
      label: "Client Name",
      type: FieldType.TEXT,
      placeholder: "Enter client name",
      required: true,
      disabled: isLoading,
    },
    {
      name: "email",
      label: "Client Email",
      type: FieldType.EMAIL,
      placeholder: "client@example.com",
      required: true,
      disabled: isLoading,
    },
  ];

  const handleConfirm = (formData?: Record<string, unknown>) => {
    if (!formData) return;
    const { name, email } = formData as { name: string; email: string };

    if (mode === "add") {
      createClient(
        { name, email },
        {
          onSuccess: () => {
            toast.success("Client created successfully");
            onOpenChange(false);
            onSuccess?.();
          },
        }
      );
    } else if (client) {
      updateClient(
        { clientId: client.id, payload: { name, email } },
        {
          onSuccess: () => {
            toast.success("Client updated successfully");
            onOpenChange(false);
            onSuccess?.();
          },
        }
      );
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      isLoading={isLoading}
      title={mode === "add" ? "Add Client" : "Edit Client"}
      description={
        mode === "add"
          ? "Enter the client's details to add them to your directory."
          : "Update the client's details."
      }
      confirmText={mode === "add" ? "Add Client" : "Update Client"}
      loadingText={mode === "add" ? "Adding..." : "Updating..."}
      icon={mode === "add" ? UserPlus : Pencil}
      formFields={fields}
      defaultValues={
        mode === "edit" && client
          ? { name: client.name, email: client.email }
          : { name: "", email: "" }
      }
      onConfirm={handleConfirm}
    />
  );
};

export default ClientFormDialog;
