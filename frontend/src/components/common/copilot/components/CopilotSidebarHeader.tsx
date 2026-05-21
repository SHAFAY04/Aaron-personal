import { RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui";
import Images from "@/assets/images/Images";

interface CopilotSidebarHeaderProps {
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onMediaUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onReset: () => void;
  onClose: () => void;
}

export function CopilotSidebarHeader({
  fileInputRef,
  onMediaUpload,
  onReset,
  onClose,
}: CopilotSidebarHeaderProps) {
  return (
    <div className="flex bg-forest-900 rounded-tl-xl items-center justify-between p-4">
      <div className="flex items-center gap-2">
        <img src={Images.LogoIcon} alt="Landwise Logo" className="h-8 w-auto" />
        <h2 className="uppercase text-xs font-semibold text-ash-400">Property Analysis Assistant</h2>
      </div>
      <div className="flex items-center gap-1.5 bg-forest-800 px-2.5 py-1 rounded-full">
        <span className="w-2 h-2 bg-success-300 rounded-full" />
        <span className="text-xs font-medium text-success-300">Active</span>
      </div>
      <div className="flex items-center gap-2">
        <input ref={fileInputRef} type="file" multiple accept=".pdf,.doc,.docx" onChange={onMediaUpload} className="hidden" />
        <Button onClick={onReset} variant="ghost" className="p-2 bg-ash-700 hover:bg-ash-600" title="Reset chat">
          <RefreshCw className="w-4 h-4 text-ash-200 hover:text-white" />
        </Button>
        <Button onClick={onClose} variant="ghost" className="p-2 bg-ash-700 hover:bg-ash-600" title="Close sidebar">
          <X className="w-4 h-4 text-ash-200 hover:text-white" />
        </Button>
      </div>
    </div>
  );
}