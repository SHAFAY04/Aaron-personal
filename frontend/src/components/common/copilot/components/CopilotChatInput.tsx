import { Paperclip, Upload } from "lucide-react";
import { Button } from "@/components/ui";
import ChatInput from "./ChatInput";

interface PendingChange {
  id: string;
  label: string;
  oldValue?: string;
  newValue?: string;
  type?: string;
}

interface EnhancedInputProps {
  onSend: (value: string) => void | Promise<void>;
  isLoading: boolean;
  activityStatus?: string | null;
  activityStatusVariant?: "web" | "documents" | "compose";
  webSearchEnabled: boolean;
  onWebSearchEnabledChange: (enabled: boolean) => void;
  uploadedMedia: File[];
  uploadDestination: "property" | "market_context";
  isUploadingFromSidebar: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onSetUploadedMedia: React.Dispatch<React.SetStateAction<File[]>>;
  onSetUploadDestination: React.Dispatch<React.SetStateAction<"property" | "market_context">>;
  onRemoveMedia: (index: number) => void;
  onUploadFromInput: () => void;
  uploadSuccessHint?: string | null;
}

export function EnhancedInput({
  onSend,
  isLoading,
  activityStatus,
  activityStatusVariant,
  webSearchEnabled,
  onWebSearchEnabledChange,
  uploadedMedia,
  uploadDestination,
  isUploadingFromSidebar,
  fileInputRef,
  onSetUploadedMedia,
  onSetUploadDestination,
  onRemoveMedia,
  onUploadFromInput,
  uploadSuccessHint,
}: EnhancedInputProps) {
  const handleSubmit = (value: string) => {
    const t = value.trim();
    if (t) void Promise.resolve(onSend(t));
  };

  return (
    <div className="space-y-3">
      {uploadedMedia.length > 0 && (
        <div className="bg-ash-50 p-3 rounded text-xs">
          {!uploadSuccessHint ? (
          <>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-ash-600">Documents attached ({uploadedMedia.length})</p>
            <button
              type="button"
              className="text-ash-500 cursor-pointer hover:text-ash-700"
              onClick={() => onSetUploadedMedia([])}
              disabled={isUploadingFromSidebar}
            >
              Clear all
            </button>
          </div>
          <div className="flex gap-2 flex-wrap">
            {uploadedMedia.map((file, index) => (
              <div key={index} className="bg-white px-2 py-1 rounded border border-ash-200 flex items-center gap-2">
                <span className="text-ash-700 truncate max-w-[100px]">{file.name}</span>
                <button disabled={isUploadingFromSidebar} onClick={() => onRemoveMedia(index)} className="text-red-500 cursor-pointer hover:text-red-700 font-bold disabled:cursor-not-allowed">×</button>
              </div>
            ))}
          </div>
          {isUploadingFromSidebar && (
            <div className="mt-2 flex items-center gap-2 text-ash-600">
              <div className="h-3.5 w-3.5 rounded-full border-2 border-forest-600 border-t-transparent animate-spin shrink-0" />
              <span>Uploading {uploadedMedia.length} document(s)...</span>
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="text-ash-600">Use for:</label>
            <select
              value={uploadDestination}
              disabled={isUploadingFromSidebar}
              onChange={(e) => onSetUploadDestination(e.target.value as "property" | "market_context")}
              className="h-8 cursor-pointer disabled:cursor-not-allowed rounded-md border border-ash-250 px-2 text-ash-700 bg-white"
            >
              <option value="property">Attach to Property</option>
              <option value="market_context">Market Context</option>
            </select>
            <Button
              size="sm"
              icon={Upload}
              isLoading={isUploadingFromSidebar}
              onClick={onUploadFromInput}
            >
              Upload Documents
            </Button>
          </div>
          </> ) : (
            <p className="mt-2 text-emerald-700">
              The documents uploaded successfully, ask for it. {uploadSuccessHint}
            </p>
          )}
        </div>
      )}
      <ChatInput
        webSearchEnabled={webSearchEnabled}
        onWebSearchEnabledChange={onWebSearchEnabledChange}
        onSendMessage={handleSubmit}
        isLoading={isLoading}
        activityStatus={activityStatus}
        activityStatusVariant={activityStatusVariant}
        uploadSuccessHint={uploadSuccessHint}
        uploadButton={(closeDropdown) => (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              closeDropdown();
              fileInputRef.current?.click();
            }}
            title="Attach documents"
            className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-ash-700 hover:bg-ash-50 transition-colors"
          >
            <Paperclip className="w-4 h-4" />
            <span className="flex-1 text-left">Attach documents</span>
          </Button>
        )}
      />
    </div>
  );
}