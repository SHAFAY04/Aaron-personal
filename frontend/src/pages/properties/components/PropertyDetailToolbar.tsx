import { Save, MapPin, RefreshCw, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { PageTitle } from "@/components/common";

interface PropertyDetailToolbarProps {
  propertyAddress: string;
  isRegeneratingDetails: boolean;
  openRegenerateDialog: boolean;
  setOpenRegenerateDialog: (open: boolean) => void;
  propertyDetailsId: number | string | undefined;
  onOpenMap: () => void;
  onRegenerateDetails: () => void;
  onOpenDocuments: () => void;
  onSaveChanges: () => void;
}

export default function PropertyDetailToolbar({
  propertyAddress,
  isRegeneratingDetails,
  openRegenerateDialog,
  setOpenRegenerateDialog,
  propertyDetailsId,
  onOpenMap,
  onRegenerateDetails,
  onOpenDocuments,
  onSaveChanges,
}: PropertyDetailToolbarProps) {
  const navigate = useNavigate();

  return (
    <div className="shrink-0 bg-forest-30 pb-4 mb-2">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-start gap-3">
          <PageTitle
            regenerateBtn={
              <div className="flex items-center gap-2">
                <Button onClick={onOpenMap} variant="outline" className="flex items-center gap-1.5 h-8 px-3 text-xs">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Map</span>
                </Button>
                <Button
                  onClick={() => setOpenRegenerateDialog(true)}
                  variant="outline"
                  className="flex items-center gap-1.5 h-8 px-3 text-xs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRegeneratingDetails ? "animate-spin" : ""}`} />
                  <span>Refresh</span>
                </Button>
              </div>
            }
            sectionSpacing="m-0"
            title="Property Details"
            description={propertyAddress}
            isBackButton
            onBackClick={() => navigate(-1)}
          />
          <ConfirmDialog
            open={openRegenerateDialog}
            onOpenChange={setOpenRegenerateDialog}
            isLoading={isRegeneratingDetails}
            title="Regenerate Property Details"
            description="Are you sure you want to regenerate this property? This will fetch the latest details and will discard the current changes."
            confirmText="Regenerate"
            cancelText="Cancel"
            variant="success"
            onConfirm={onRegenerateDetails}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={onOpenDocuments}
            disabled={!propertyDetailsId}
            className="gap-1.5 h-8 px-3 text-xs"
          >
            <FileText className="w-4 h-4" />
            <span className="font-semibold">Docs</span>
          </Button>
          <Button variant="primary" onClick={onSaveChanges} className="flex items-center gap-2 h-9 px-5">
            <Save className="w-4 h-4" />
            <span className="font-semibold">Save</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
