import type { HTMLAttributes, ThHTMLAttributes, TdHTMLAttributes, Ref } from "react";
import { cn } from "@/utils/cn";

function Table({ className, ref, ...props }: HTMLAttributes<HTMLTableElement> & { ref?: Ref<HTMLTableElement> }) {
  return <table ref={ref} className={cn("w-full text-sm", className)} {...props} />;
}

function TableHeader({ className, ref, ...props }: HTMLAttributes<HTMLTableSectionElement> & { ref?: Ref<HTMLTableSectionElement> }) {
  return <thead ref={ref} className={cn(className)} {...props} />;
}

function TableBody({ className, ref, ...props }: HTMLAttributes<HTMLTableSectionElement> & { ref?: Ref<HTMLTableSectionElement> }) {
  return <tbody ref={ref} className={cn(className)} {...props} />;
}

function TableRow({ className, ref, ...props }: HTMLAttributes<HTMLTableRowElement> & { ref?: Ref<HTMLTableRowElement> }) {
  return <tr ref={ref} className={cn(className)} {...props} />;
}

function TableHead({ className, ref, ...props }: ThHTMLAttributes<HTMLTableCellElement> & { ref?: Ref<HTMLTableCellElement> }) {
  return <th ref={ref} className={cn("text-left align-middle", className)} {...props} />;
}

function TableCell({ className, ref, ...props }: TdHTMLAttributes<HTMLTableCellElement> & { ref?: Ref<HTMLTableCellElement> }) {
  return <td ref={ref} className={cn("align-middle", className)} {...props} />;
}

function TableCaption({ className, ref, ...props }: HTMLAttributes<HTMLTableCaptionElement> & { ref?: Ref<HTMLTableCaptionElement> }) {
  return <caption ref={ref} className={cn("text-sm text-ash-400", className)} {...props} />;
}

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableCaption };
