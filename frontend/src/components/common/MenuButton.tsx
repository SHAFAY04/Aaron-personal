import React from 'react'
import {Button} from '../ui'

interface MenuButtonProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  variant?: "default" | "danger";
}

const MenuButton = ({ icon: Icon, label, onClick, variant = "default" }: MenuButtonProps) => {
  const buttonVariant = "ghost";
  const textColor = variant === "danger" ? "text-danger-600" : "text-forest-830";
  const hoverBg = variant === "danger" ? "bg-danger-50 hover:bg-danger-200" : "hover:bg-forest-50";

  return (
    <Button
      onClick={onClick}
      className={`w-full justify-start ${textColor} ${hoverBg} px-4 py-2.5 text-left`}
      variant={buttonVariant}
    >
      <Icon className={`w-4 h-4 ${textColor}`} />
      {label}
    </Button>
  );
}

export default MenuButton;