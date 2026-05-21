import type { ComponentPropsWithoutRef, ElementRef, HTMLAttributes, Ref } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"

import { cn } from "../../utils/cn"

const Dialog = DialogPrimitive.Root

const DialogTrigger = DialogPrimitive.Trigger

const DialogPortal = DialogPrimitive.Portal

const DialogClose = DialogPrimitive.Close

function DialogOverlay({
	className,
	ref,
	...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay> & { ref?: Ref<ElementRef<typeof DialogPrimitive.Overlay>> }) {
	return (
		<DialogPrimitive.Overlay
			ref={ref}
			className={cn(
				"fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
				className
			)}
			{...props}
		/>
	)
}

function DialogContent({
	className,
	children,
	ref,
	...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { ref?: Ref<ElementRef<typeof DialogPrimitive.Content>> }) {
	return (
		<DialogPortal>
			<DialogOverlay />
			<DialogPrimitive.Content
				ref={ref}
				onEscapeKeyDown={(e) => e.preventDefault()}
				onInteractOutside={(e) => e.preventDefault()}
				onPointerDownOutside={(e) => e.preventDefault()}
				className={cn(
					"fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-white px-6 pb-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg",
					className
				)}
				{...props}
			>
				{children}
			</DialogPrimitive.Content>
		</DialogPortal>
	)
}

const DialogHeader = ({
	className,
	children,
	...props
}: HTMLAttributes<HTMLDivElement>) => (
	<div
		className={cn(
			"sticky top-0 z-50 flex items-start pt-6 justify-between backdrop-blur-sm",
			className
		)}
		{...props}
	>
		<div className="flex flex-col space-y-1.5">
			{children}
		</div>

		{/* Close Button in Header */}
		<DialogPrimitive.Close className="ml-4 text-ash-600 cursor-pointer rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none">
			<X className="h-4 w-4" />
			<span className="sr-only">Close</span>
		</DialogPrimitive.Close>
	</div>
)

const DialogFooter = ({
	className,
	...props
}: HTMLAttributes<HTMLDivElement>) => (
	<div
		className={cn(
			"flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
			className
		)}
		{...props}
	/>
)

function DialogTitle({
	className,
	ref,
	...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Title> & { ref?: Ref<ElementRef<typeof DialogPrimitive.Title>> }) {
	return (
		<DialogPrimitive.Title
			ref={ref}
			className={cn(
				"text-lg font-semibold leading-none tracking-tight",
				className
			)}
			{...props}
		/>
	)
}

function DialogDescription({
	className,
	ref,
	...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Description> & { ref?: Ref<ElementRef<typeof DialogPrimitive.Description>> }) {
	return (
		<DialogPrimitive.Description
			ref={ref}
			className={cn("text-sm text-muted-foreground", className)}
			{...props}
		/>
	)
}

export {
	Dialog,
	DialogPortal,
	DialogOverlay,
	DialogClose,
	DialogTrigger,
	DialogContent,
	DialogHeader,
	DialogFooter,
	DialogTitle,
	DialogDescription,
}
