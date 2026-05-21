import { ReactNode } from "react";
import { cn } from "@/utils/cn";

interface AlertBannerProps {
  title: string;
  description: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
  contentClassName?: string;
}

export default function AlertBanner({
  title,
  description,
  icon,
  action,
  className,
  titleClassName,
  descriptionClassName,
  contentClassName,
}: AlertBannerProps) {
  return (
    <div className={cn("rounded-lg border p-4 flex items-start gap-3", className)}>
      {icon}
      <div className={cn("flex-1", contentClassName)}>
        <h4 className={cn("text-sm font-semibold mb-1", titleClassName)}>{title}</h4>
        <p className={cn("text-sm", descriptionClassName)}>{description}</p>
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}