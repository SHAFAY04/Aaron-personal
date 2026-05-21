import { FormFieldComponent, generateSchema, FieldType } from "@/components/common";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { SettingSection } from "../SettingsPage";
import {Button} from "@/components/ui";

export default function SettingsCard({
  section,
  showPasswords,
  togglePassword,
}: {
  section: SettingSection;
  showPasswords: Record<string, boolean>;
  togglePassword: (fieldName: string) => void;
}) {
  // Generate validation schema from fields
  const validationSchema = generateSchema(section.fields);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    defaultValues: section.defaultValues,
    resolver: zodResolver(validationSchema),
    mode: "onChange",
  });

  const onSubmit = (data: any) => {
    toast.success(`${section.title} updated successfully!`);
    
    // Reset password fields after successful submission
    if (section.id === "security") {
      reset();
    }
  };

  const Icon = section.icon;

  return (
    <div className="bg-white border border-forest-200 rounded-xl p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-forest-90 text-forest-700 flex items-center justify-center">
          <Icon className="w-5 h-5" />
        </div>
        <h3 className="text-lg font-semibold text-forest-900">{section.title}</h3>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {section.fields.map((field) => (
          <FormFieldComponent
            key={field.name}
            field={field}
            control={control}
            errors={errors}
            showPassword={field.type === FieldType.PASSWORD ? showPasswords[field.name] : undefined}
            togglePassword={field.type === FieldType.PASSWORD ? () => togglePassword(field.name) : undefined}
          />
        ))}

        <Button
          type="submit"
          variant="primary"
          className="w-full"
        >
          {section.buttonText}
        </Button>
      </form>
    </div>
  );
}