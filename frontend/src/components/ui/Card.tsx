import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/utils/cn";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
  padding?: "xs" | "sm" | "md" | "lg" | "xl";
  border?: boolean;
  hoverable?: boolean;
  rounded?: "sm" | "md" | "lg" | "xl";
  variant?: "default" | "subtle" | "light";
}

const paddingClasses = {
  xs: "p-2",
  sm: "p-3",
  md: "p-4",
  lg: "p-6",
  xl: "p-8",
};

const roundedClasses = {
  sm: "rounded-md",
  md: "rounded-lg",
  lg: "rounded-xl",
  xl: "rounded-2xl",
};

const variantClasses = {
  default: "bg-white",
  subtle: "bg-ash-50",
  light: "bg-ash-150",
};

export function Card({
  children,
  className,
  padding = "md",
  border = true,
  hoverable = false,
  rounded = "lg",
  variant = "default",
  ref,
  ...props
}: CardProps) {
  return (
    <div
      ref={ref}
      className={cn(
        paddingClasses[padding],
        roundedClasses[rounded],
        variantClasses[variant],
        border && "border border-ash-150",
        hoverable && "hover:shadow-lg transition-shadow duration-200",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export function CardHeader({ children, className, ref, ...props }: CardHeaderProps) {
  return (
    <div
      ref={ref}
      className={cn("mb-4 pb-4 border-b border-ash-150", className)}
      {...props}
    >
      {children}
    </div>
  );
}

interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  ref?: Ref<HTMLHeadingElement>;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
}

const titleSizeClasses = {
  sm: "text-sm font-semibold",
  md: "text-base font-semibold",
  lg: "text-lg font-bold",
};

export function CardTitle({ children, className, size = "md", ref, ...props }: CardTitleProps) {
  return (
    <h3
      ref={ref}
      className={cn("text-forest-900", titleSizeClasses[size], className)}
      {...props}
    >
      {children}
    </h3>
  );
}

interface CardDescriptionProps extends HTMLAttributes<HTMLParagraphElement> {
  ref?: Ref<HTMLParagraphElement>;
  children: ReactNode;
}

export function CardDescription({ children, className, ref, ...props }: CardDescriptionProps) {
  return (
    <p
      ref={ref}
      className={cn("text-sm text-ash-600 mt-1", className)}
      {...props}
    >
      {children}
    </p>
  );
}

interface CardContentProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export function CardContent({ children, className, ref, ...props }: CardContentProps) {
  return (
    <div ref={ref} className={cn("", className)} {...props}>
      {children}
    </div>
  );
}

interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

export function CardFooter({ children, className, ref, ...props }: CardFooterProps) {
  return (
    <div
      ref={ref}
      className={cn("mt-4 pt-4 border-t border-ash-150 flex gap-2", className)}
      {...props}
    >
      {children}
    </div>
  );
}
