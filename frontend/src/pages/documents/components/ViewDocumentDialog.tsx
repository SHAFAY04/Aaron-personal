import { FileText, X } from "lucide-react";
import { allDocuments } from "@/constants/constants";
import {Button, Dialog, DialogContent, DialogTitle} from "@/components/ui";

interface ViewDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: (typeof allDocuments)[number] | null;
}

export default function ViewDocumentDialog({
  open,
  onOpenChange,
  document,
}: ViewDocumentDialogProps) {
  if (!document) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-6 bg-white rounded-xl">
        <div className="flex items-center justify-between mb-4">
          <DialogTitle className="text-lg font-semibold text-forest-900">
            {document.name}
          </DialogTitle>
          <Button
            onClick={() => onOpenChange(false)}
            icon={X}
            variant="ghost"
            className="p-0"
          />
        </div>
        <div className="bg-forest-50)rounded-lg p-12 text-center">
          <FileText className="w-16 h-16 text-forest-420 mx-auto mb-4" />
          <p className="text-sm text-forest-500">File preview not available</p>
          <p className="text-xs text-forest-380 mt-2">
            {document.size} • {document.type.toUpperCase()}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
