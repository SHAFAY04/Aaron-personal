import React from 'react';
import { Controller } from 'react-hook-form';
import { z } from "zod";
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/utils/cn';

// Field types enum
export enum FieldType {
  TEXT = 'text',
  EMAIL = 'email',
  PASSWORD = 'password',
  TEXTAREA = 'textarea',
  SELECT = 'select',
  CHECKBOX = 'checkbox',
  RADIO = 'radio',
  NUMBER = 'number',
  DATE = 'date',
  TEL = 'tel'
}
export interface FieldOption {
  value: string;
  label: string;
}
export interface FormField {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  required?: boolean;
  validation?: z.ZodTypeAny;
  matchField?: { name: string; message: string };
  options?: FieldOption[];
  rows?: number;
  className?: string;
  disabled?: boolean;
}

export const generateSchema = (fields: FormField[]): z.ZodTypeAny => {
  const shape: Record<string, z.ZodTypeAny> = {};

  fields.forEach((field) => {
    if (field.validation) {
      shape[field.name] = field.validation;
      return;
    }

    let validator: z.ZodTypeAny;

    switch (field.type) {
      case FieldType.EMAIL:
        validator = field.required
          ? z.string().min(1, `${field.label} is required`).email("Please enter a valid email address").regex(/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/, "Email must include a valid domain (e.g., example.com)")
          : z.string().email("Please enter a valid email address").regex(/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/, "Email must include a valid domain (e.g., example.com)").or(z.literal(""));
        break;

      case FieldType.PASSWORD:
        validator = field.required
          ? z.string().min(1, `${field.label} is required`)
          : z.string();
        break;

      case FieldType.NUMBER:
        validator = field.required
          ? z.coerce.number({ invalid_type_error: `${field.label} must be a number` })
          : z.coerce.number({ invalid_type_error: `${field.label} must be a number` }).optional();
        break;

      case FieldType.CHECKBOX:
        validator = field.required
          ? z.literal(true, { errorMap: () => ({ message: `${field.label} must be checked` }) })
          : z.boolean();
        break;

      default:
        validator = field.required
          ? z.string().min(1, `${field.label} is required`)
          : z.string();
    }

    shape[field.name] = validator;
  });

  const baseSchema = z.object(shape);

  const matchFields = fields.filter((f) => f.matchField);
  if (matchFields.length === 0) return baseSchema;

  let schema: z.ZodTypeAny = baseSchema;
  for (const field of matchFields) {
    schema = (schema as any).refine(
      (data: any) => data[field.name] === data[field.matchField!.name],
      { message: field.matchField!.message, path: [field.name] }
    );
  }
  return schema;
};

const FormFieldComponent: React.FC<{
  field: FormField;
  control: any;
  errors: any;
  showPassword?: boolean;
  togglePassword?: () => void;
}> = ({ field, control, errors, showPassword, togglePassword }) => {
  const error = errors[field.name];

  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-forest-830 mb-2">
        {field.label}
        {field.required && <span className="text-red-500 ml-1">*</span>}
      </label>

      <Controller
        name={field.name}
        control={control}
        render={({ field: formField }) => {
          switch (field.type) {
            case FieldType.PASSWORD:
              return (
                <div className="relative">
                  <input
                    // {...formField}
                    onChange={formField?.onChange}
                    onBlur={formField?.onBlur}
                    name={formField.name}
                    ref={formField.ref}
                    value={formField?.value ?? ""}
                    type={showPassword ? 'text' : 'password'}
                    placeholder={field.placeholder}
                    disabled={field.disabled}
                    className={`w-full px-3 py-2.5 border border-forest-200 rounded-lg text-sm text-forest-830 bg-white outline-none focus:border-forest-340 ${error ? 'border-red-500' : ''
                      } ${field.className || ''}`}
                  />
                  <button
                    type="button"
                    onClick={togglePassword}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-forest-450"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              );

            case FieldType.TEXTAREA:
              return (
                <textarea
                  {...formField}
                  rows={field.rows || 4}
                  placeholder={field.placeholder}
                  disabled={field.disabled}
                  className={`w-full px-3 py-2.5 border border-forest-200 rounded-lg text-sm text-forest-830 bg-white outline-none focus:border-forest-340 resize-vertical ${error ? 'border-red-500' : ''
                    } ${field.className || ''}`}
                />
              );

            case FieldType.SELECT:
              return (
                <select
                  {...formField}
                  disabled={field.disabled}
                  className={`w-full px-3 py-2.5 border border-forest-200 rounded-lg text-sm text-forest-830 bg-white outline-none focus:border-forest-340 ${error ? 'border-red-500' : ''
                    } ${field.className || ''}`}
                >
                  <option value="">{field.placeholder || 'Select an option'}</option>
                  {field.options?.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              );

            case FieldType.CHECKBOX:
              return (
                <div className="flex items-center">
                  <input
                    {...formField}
                    type="checkbox"
                    checked={formField.value || false}
                    disabled={field.disabled}
                    className={`w-4 h-4 text-primary border-ash-200 rounded focus:ring-primary focus:ring-2 ${field.className || ''}`}
                  />
                  <span className="ml-2 text-sm text-ash-600">{field.placeholder}</span>
                </div>
              );

            case FieldType.RADIO:
              return (
                <div className="space-y-2">
                  {field.options?.map((option) => (
                    <div key={option.value} className="flex items-center">
                      <input
                        {...formField}
                        type="radio"
                        value={option.value}
                        checked={formField.value === option.value}
                        disabled={field.disabled}
                        className="w-4 h-4 text-primary border-ash-200 focus:ring-primary focus:ring-2"
                      />
                      <span className="ml-2 text-sm text-ash-600">{option.label}</span>
                    </div>
                  ))}
                </div>
              );

            default:
              return (
                <input
                  value={formField.value ?? ""}
                  onChange={formField.onChange}
                  onBlur={formField.onBlur}
                  name={formField.name}
                  ref={formField.ref}
                  type={field.type}
                  placeholder={field.placeholder}
                  disabled={field.disabled}
                  className={`w-full px-3 py-2.5 border border-forest-200 rounded-lg text-sm text-forest-830 bg-white outline-none focus:border-forest-340 ${error ? 'border-red-500' : ''
                    } ${field.className || ''}`}
                />
              );
          }
        }}
      />

      {error && (
        <p className="mt-1 text-sm text-red-500">{error.message}</p>
      )}
    </div>
  );
};

export default FormFieldComponent;

export const FormLabel: React.FC<
  React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }
> = ({ children, required, className, ...props }) => (
  <label
    className={cn("block text-sm font-medium text-forest-830 mb-2", className)}
    {...props}
  >
    {children}
    {required && <span className="text-red-500 ml-1">*</span>}
  </label>
);

export function FormInput({
  error,
  className,
  ref,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { error?: boolean; ref?: React.Ref<HTMLInputElement> }) {
  return (
    <input
      ref={ref}
      className={cn(
        "w-full px-3 py-2.5 border border-forest-200 rounded-lg text-sm text-forest-830 bg-white outline-none focus:border-forest-340",
        error && "border-red-500",
        className,
      )}
      {...props}
    />
  );
}

export const FormError: React.FC<{ message?: string }> = ({ message }) =>
  message ? <p className="mt-1 text-sm text-red-500">{message}</p> : null;