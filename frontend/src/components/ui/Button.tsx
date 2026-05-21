import { LucideIcon, Loader2 } from "lucide-react";
import { cn } from "@/utils/cn";
import { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  onClick?: () => void;
  children?: React.ReactNode;
  icon?: LucideIcon;
  variant?: "primary" | "secondary" | "outline" | "danger" | "success" | "ghost";
  className?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  isLoading?: boolean;
  size?: "sm" | "md" | "lg";
}

export default function Button({
  onClick,
  children,
  icon: Icon,
  variant = "primary",
  className,
  type = "button",
  disabled = false,
  isLoading = false,
  size = "md",
  ...rest
}: ButtonProps) {
  
  const sizeStyles = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2.5 text-sm",
    lg: "px-6 py-3 text-base",
  };

  const variantStyles = {
    primary: "bg-primary text-white hover:bg-forest-850",
    secondary: "bg-forest-500 text-white hover:bg-forest-580",
    outline: "bg-white text-primary border border-primary hover:bg-forest-50",
    danger: "bg-danger-600 text-white hover:bg-danger-500",
    success: "bg-primary text-white hover:bg-forest-850",
    ghost: "bg-transparent text-ash-700 hover:bg-ash-50",
  };

  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={cn(
        "cursor-pointer rounded-lg font-semibold transition-all flex items-center justify-center gap-2",
        sizeStyles[size],
        variantStyles[variant],
        isDisabled && "opacity-50 cursor-not-allowed hover:opacity-50",
        className
      )}
      {...rest}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          {children}
        </>
      ) : (
        <>
          {Icon && <Icon className="w-4 h-4" />}
          {children}
        </>
      )}
    </button>
  );
}
