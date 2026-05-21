import { Search, X } from "lucide-react";
import { cn } from "@/utils/cn";
import { useDebounceCallback } from "@/hooks/useDebounceCallback";
import { useState, useEffect } from "react";
import { Button } from "../ui";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  debounceDelay?: number;
}

export default function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  className,
  debounceDelay = 500,
}: SearchInputProps) {
  const [localValue, setLocalValue] = useState(value);

  const debouncedOnChange = useDebounceCallback(onChange, debounceDelay);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (val: string) => {
    setLocalValue(val);
    debouncedOnChange(val);
  };

  const handleClear = () => {
    setLocalValue("");
    onChange(""); // immediate reset (no debounce)
  };

  return (
    <div className={cn("flex-1 min-w-[220px] relative", className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-forest-380" />

      <input
        type="text"
        value={localValue}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-9 h-10 rounded-lg border border-forest-200 text-sm text-forest-830 placeholder:text-forest-380 bg-forest-20 outline-none focus:border-forest-340"
      />

      {localValue && (
        <Button
          type="button"
          variant="ghost"
          onClick={handleClear}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-0"
        >
          <X className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}