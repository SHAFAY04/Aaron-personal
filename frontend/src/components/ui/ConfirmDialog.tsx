import React, { useState } from 'react';
import { LucideIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormFieldComponent, generateSchema} from '@/components/common';
import type { FormField } from '@/components/common';
import {Button, Dialog, DialogContent, DialogTitle} from '@/components/ui';

interface ConfirmDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	isLoading?: boolean;
	title: string;
	description: string;
	confirmText?: string;
	loadingText?: string;
	cancelText?: string;
	onConfirm: (formData?: Record<string, unknown>) => void;
	onCancel?: () => void;
	variant?: 'default' | 'danger' | 'success';
	icon?: LucideIcon;
	formFields?: FormField[];
	defaultValues?: Record<string, unknown>;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
	open,
	onOpenChange,
	isLoading = false,
	title,
	description,
	confirmText = 'Confirm',
	loadingText = 'Processing...',
	cancelText = 'Cancel',
	onConfirm,
	onCancel,
	variant = 'default',
	icon: Icon,
	formFields,
	defaultValues = {},
}) => {
	const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});

	// Generate validation schema if form fields are provided
	const validationSchema = formFields ? generateSchema(formFields) : undefined;

	const {
		control,
		handleSubmit,
		formState: { errors },
		reset,
	} = useForm({
		defaultValues,
		resolver: validationSchema ? zodResolver(validationSchema) : undefined,
		mode: 'onChange',
	});

	const togglePassword = (fieldName: string) => {
		setShowPasswords((prev) => ({
			...prev,
			[fieldName]: !prev[fieldName],
		}));
	};

	const handleCancel = () => {
		if (onCancel) {
			onCancel();
		}
		reset();
		onOpenChange(false);
	};

	const handleConfirm = (data?: Record<string, unknown>) => {
		onConfirm(data);
	};

	const getButtonVariant = () => {
		switch (variant) {
			case 'danger':
				return 'danger';
			case 'success':
				return 'success';
			default:
				return 'primary';
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-md p-6 bg-white rounded-lg shadow-xl">
				<DialogTitle className="text-xl font-semibold text-ash-950 mb-4">
					{title}
				</DialogTitle>
				<p className="text-ash-600 mb-6">{description}</p>
				
				{formFields && formFields.length > 0 ? (
					<form onSubmit={handleSubmit((data) => handleConfirm(data))} className="mb-6">
						{formFields.map((field) => (
							<FormFieldComponent
								key={field.name}
								field={field}
								control={control}
								errors={errors}
								showPassword={field.name && showPasswords[field.name]}
								togglePassword={() => field.name && togglePassword(field.name)}
							/>
						))}
						<div className="flex gap-3 justify-end mt-6">
							<Button
								type="button"
								onClick={handleCancel}
								disabled={isLoading}
								variant="outline"
							>
								{cancelText}
							</Button>
							<Button
								type="submit"
								disabled={isLoading}
								isLoading={isLoading}
								variant={getButtonVariant()}
								icon={isLoading ? undefined : Icon}
							>
								{isLoading ? loadingText : confirmText}
							</Button>
						</div>
					</form>
				) : (
					<div className="flex gap-3 justify-end">
						<Button
							onClick={handleCancel}
							disabled={isLoading}
							variant="outline"
						>
							{cancelText}
						</Button>
						<Button
							onClick={() => handleConfirm()}
							disabled={isLoading}
							isLoading={isLoading}
							variant={getButtonVariant()}
							icon={isLoading ? undefined : Icon}
						>
							{isLoading ? loadingText : confirmText}
						</Button>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
};

export default ConfirmDialog;