import { Plus, LucideIcon, ArrowLeft, ChevronLeft } from "lucide-react";
import { ReactNode } from "react";
import {Button }from "../ui";
import { useNavigate } from "react-router-dom";

interface PropertyDetailsHeaderProps {
  title: string;
  description?: string;
  buttonText?: string;
  onButtonClick?: () => void;
  onBackClick?: () => void;
  ButtonIcon?: LucideIcon;
  sectionSpacing?: string;
  regenerateBtn?: ReactNode;
  isBackButton?: boolean;
}

export default function PageTitle({
  title,
  description,
  buttonText,
  onButtonClick,
  onBackClick,
  ButtonIcon = Plus,
  sectionSpacing = "mb-6",
  regenerateBtn,
  isBackButton = false,
}: PropertyDetailsHeaderProps) {
  const navigate = useNavigate();
  return (
    <div className={sectionSpacing}>
      <div className="flex items-center justify-between">
        <div>
        <div className="flex gap-2">
          {isBackButton && (
            <Button variant="ghost" onClick={() => (onBackClick ? onBackClick() : navigate(-1))} className="p-0" >
              <ChevronLeft className="w-5 h-5" />
            </Button>
          )}
          <h1 className="text-2xl font-semibold text-forest-900">{title}</h1>
          {regenerateBtn && (
            <div>
              {regenerateBtn}
            </div>
          )}
            </div>
          {description && (
            <p className={`text-md mt-1 text-forest-500 ${isBackButton ? "ml-7" : ""}`}>{description}</p>
          )}
        </div>
        {buttonText && onButtonClick && (
          <Button
            onClick={onButtonClick}
            icon={ButtonIcon}
            variant="primary"
          >
            {buttonText}
          </Button>
        )}
      </div>
    </div>
  );
}