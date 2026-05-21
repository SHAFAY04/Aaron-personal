import { FileText, Upload, X } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle, Button } from "@/components/ui";
import { Loader } from "@/components/common";
import { toast } from "react-toastify";
import { ALLOWED_DOC_EXTENSIONS } from "@/lib/helper";

interface UploadDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedFiles: File[];
  onSelectedFilesChange: (files: File[]) => void;
  onUploadConfirm: () => void;
  isUploading: boolean;
}

export default function UploadDocumentDialog({
  open,
  onOpenChange,
  selectedFiles,
  onSelectedFilesChange,
  isUploading,
  onUploadConfirm,
}: UploadDocumentDialogProps) {
  const ALLOWED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // docx
  "application/msword", // doc
];

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".doc"];
  const [isDragActive, setIsDragActive] = useState(false);

  const isValidFile = (file: File) => {
  const fileTypeValid = ALLOWED_TYPES.includes(file.type);

  const fileExtension = file.name
    .slice(file.name.lastIndexOf("."))
    .toLowerCase();

  const extensionValid = ALLOWED_EXTENSIONS.includes(fileExtension);

  return fileTypeValid || extensionValid;
};

  const mergeFiles = (incomingFiles: File[]) => {
    if (!incomingFiles.length) return;

    const merged = [...selectedFiles];
    incomingFiles.forEach((file) => {
       if (!isValidFile(file)) {
      // Optional: show toast / alert
        toast.info("Only PDF, DOC, and DOCX files are allowed.");
        return;
      }
      const alreadyAdded = merged.some(
        (existing) =>
          existing.name === file.name &&
          existing.size === file.size &&
          existing.lastModified === file.lastModified,
      );

      if (!alreadyAdded) {
        merged.push(file);
      }
    });

    onSelectedFilesChange(merged);
  };

  const handleRemoveFile = (removeIndex: number) => {
    onSelectedFilesChange(selectedFiles.filter((_, index) => index !== removeIndex));
  };

  const handleClose = () => {
    onOpenChange(false);
    onSelectedFilesChange([]);
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
    if (!isDragActive) setIsDragActive(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (event.currentTarget.contains(event.relatedTarget as Node)) return;
    setIsDragActive(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragActive(false);

    const droppedFiles = Array.from(event.dataTransfer.files ?? []);
    mergeFiles(droppedFiles);
  };

      
      const openUploadFilePicker = () => {
        const input = document.createElement("input");
        input.type = "file";
        input.multiple = true;
        input.accept = ".pdf,.doc,.docx";
        input.onchange = (event) => {
          const files = (event.target as HTMLInputElement).files;
          if (!files || files.length === 0) return;
          const newFiles = Array.from(files);
          const invalidFiles = newFiles.filter((file) => {
            const ext = "." + (file.name.split(".").pop()?.toLowerCase() ?? "");
            return !ALLOWED_DOC_EXTENSIONS.has(ext);
          });
          if (invalidFiles.length > 0) { toast.error("Only PDF, DOC, and DOCX files are accepted."); return; }
          onSelectedFilesChange((prev) => {
            const merged = [...prev];
            newFiles.forEach((file) => {
              const alreadyAdded = merged.some(
                (existing) =>
                  existing.name === file.name &&
                  existing.size === file.size &&
                  existing.lastModified === file.lastModified,
              );
              if (!alreadyAdded) {
                merged.push(file);
              }
            });
            return merged;
          });
        };
        input.click();
      };


  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl p-6 bg-white rounded-xl max-h-[86vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <DialogTitle className="text-lg font-semibold text-forest-900">
            Upload Documents
          </DialogTitle>
          <Button
            onClick={handleClose}
            icon={X}
            variant="ghost"
            className="p-0"
          />
        </div>

        {/* Security Info Note */}
        <div className="bg-forest-110 border border-forest-340 rounded-lg p-3 mb-4">
          <p className="text-sm text-forest-830">
            <span className="font-semibold">🔒 Secure Upload:</span> All documents uploaded are safely encrypted and stored within our secure system.
          </p>
        </div>

        <div className="space-y-4">
          {/* Drag and Drop Upload Area */}
          <div
            onClick={openUploadFilePicker}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`bg-white border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center transition-colors cursor-pointer ${
              isDragActive
                ? "border-forest-500 bg-forest-20"
                : "border-forest-200 hover:border-forest-340"
            }`}
          >
            <div className="w-12 h-12 rounded-full bg-forest-50 flex items-center justify-center mb-3">
              <Upload className="w-6 h-6 text-forest-450" />
            </div>
            <p className="text-sm font-semibold text-forest-900 mb-1">
              Drag and drop files here
            </p>
            <p className="text-sm text-forest-500 mb-1">or click to browse</p>
            <p className="text-xs text-forest-380">
              PDF and documents up to 50MB
            </p>
          </div>
          {isUploading ? (
            <Loader fullScreen={false} />
          ) : (
          selectedFiles.length > 0 && (
            <>
              <div className="bg-forest-20 border border-forest-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-forest-450">
                    Files to upload:
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectedFilesChange([])}
                    className="text-xs text-forest-500 hover:text-forest-700"
                  >
                    Clear all
                  </button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {selectedFiles.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 text-sm text-forest-830 min-w-0 justify-between"
                    >
                      <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-forest-420 shrink-0" />
                      <span className="flex-1 truncate max-w-[400px]">{file.name}</span>
                      <span className="text-xs text-forest-380">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                      </div>
                      <Button
                        onClick={() => handleRemoveFile(idx)}
                        icon={X}
                        variant="ghost"
                        className="p-1 h-auto min-w-0 text-right"
                      />
                    </div>
                  ))}
                </div>
              </div>

            </>
          ))}
              <div className="flex items-center gap-3 justify-end pt-2">
                <Button
                  onClick={handleClose}
                  variant="ghost"
                >
                  Cancel
                </Button>
                <Button
                  onClick={onUploadConfirm}
                  icon={Upload}
                  variant="primary"
                  disabled={selectedFiles.length === 0}
                >
                  Upload
                </Button>
              </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
