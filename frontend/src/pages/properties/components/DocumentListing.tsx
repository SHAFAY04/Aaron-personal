import { DataTable } from '@/components/common';
import { Button, ConfirmDialog, Dialog, DialogContent, DialogTitle } from '@/components/ui';
import { propertyDocumentColumns } from '@/constants/constants';
import { getMediaTypeForFile } from '@/lib/helper';
import { useDeletePropertyDocument, useGetPropertyDocument, useProcessPropertyDocumentList, useUploadPropertyDocument } from '@/modules/property-detail';
import { UploadDocumentDialog } from '@/pages/documents/components';
import { uploadWithSTS } from '@/utils/aws';
import { Download, Eye, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'react-toastify';

interface DocumentListingProps {
  propertyId?: number;
  open: {
    documentsDialog?: boolean;
    uploadDocumentDialog?: boolean;
    deleteDocumentDialog?: boolean;
  };
  setOpen: (state: Partial<{
    documentsDialog: boolean;
    uploadDocumentDialog: boolean;
    deleteDocumentDialog: boolean;
  }>) => void;
  onUploadLoaderStateChange?: (state: {
    active: boolean;
    files: Array<{ name: string; size?: number }>;
  }) => void;
}

const DocumentListing = ({ open, setOpen, propertyId, onUploadLoaderStateChange }: DocumentListingProps) => {
  const [deleteDocumentId, setDeleteDocumentId] = useState<number | null>(null);
  const [selectedUploadFiles, setSelectedUploadFiles] = useState<File[]>([]);

  const {
    data: propertyDocument,
    isPending: isLoadingPropertyDocument,
    isError: isErrorPropertyDocument,
  } = useGetPropertyDocument(propertyId, { enabled: open.documentsDialog });

  const { mutateAsync: uploadPropertyDocumentAsync, isPending: isUploadingPropertyDocument } =
    useUploadPropertyDocument();
  const { mutateAsync: processPropertyDocumentListAsync, isPending: isProcessingPropertyDocumentList } =
    useProcessPropertyDocumentList();
  const { mutate: deletePropertyDocument, isPending: isDeletingPropertyDocument } =
    useDeletePropertyDocument();

  const handleUploadDocumentConfirm = async () => {
    const filesToUse = selectedUploadFiles.length > 0 ? selectedUploadFiles : selectedUploadFiles;
    if (filesToUse.length === 0) return;
    setOpen({"uploadDocumentDialog": false});
    onUploadLoaderStateChange?.({
      active: true,
      files: selectedUploadFiles.map((file) => ({ name: file.name, size: file.size })),
    });
      try {
        const items: Array<{ mediaId: number; propertyId?: number }> = [];
        let failedCount = 0;
        for (const file of filesToUse) {
          const uploadedItem = await uploadSelectedFile(file);
          if (uploadedItem) items.push(uploadedItem);
          else failedCount += 1;
        }
        if (items.length > 0) {
          await processPropertyDocumentListAsync({ items });
          toast.success(`${items.length} document(s) uploaded successfully!`);
        }
        if (failedCount > 0) toast.error(`${failedCount} of ${filesToUse.length} files failed to upload.`);
        if (items.length === 0 && failedCount === 0) toast.error("No documents were uploaded.");
      } catch {
        toast.error("Failed to process uploaded documents.");
      } finally {
        setOpen({"uploadDocumentDialog": false});
        setSelectedUploadFiles([]);
        onUploadLoaderStateChange?.({ active: false, files: [] });
      }
    };

  const handleDeleteDocument = (id: number) => {
    deletePropertyDocument(id, {
      onSuccess: () => {
        toast.success("Document deleted successfully!");
        setOpen({"deleteDocumentDialog": false});
        setDeleteDocumentId(null);
        setOpen({"documentsDialog": false});
      },
      onError: () => {
        console.log("Failed to delete document with id", id);
      },
    });
  };

  const uploadSelectedFile = async (file: File): Promise<{ mediaId: number; propertyId?: number } | null> => {
    const ext = "." + (file.name.split(".").pop()?.toLowerCase() ?? "");
    try {
      const uploadRes = await uploadPropertyDocumentAsync({
        fileName: file.name,
        mediaType: getMediaTypeForFile(file.name),
        isPublic: true,
        meta: { name: file.name, extension: ext, mime_type: file.type, size: file.size },
      });
      await uploadWithSTS(file, {
        AccessKeyId: uploadRes.access_key_id,
        SecretAccessKey: uploadRes.secret_access_key,
        SessionToken: uploadRes.session_token,
        Path: uploadRes.file_path,
      });
      return {
        mediaId: Number(uploadRes.id),
        propertyId: propertyId
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      toast.error(`Failed to upload "${file.name}": ${errorMsg}`);
      return null;
    }
  };

  return (
    <>
      <Dialog open={open.documentsDialog} onOpenChange={(value) => setOpen({ documentsDialog: value })}>
        <DialogContent className="max-w-5xl w-[calc(100vw-2rem)] p-6 bg-white rounded-xl flex flex-col max-h-[88vh] gap-0 overflow-hidden">
          <div className="flex items-center justify-between mb-4 shrink-0">
            <DialogTitle className="text-lg font-semibold text-forest-900">
              Uploaded Documents
            </DialogTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setOpen({ uploadDocumentDialog: true })}
                disabled={isUploadingPropertyDocument}
                className="gap-1.5 h-8 px-3 text-xs"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Document</span>
              </Button>
              <Button
                type="button"
                onClick={() => setOpen({ documentsDialog: false })}
                icon={X}
                variant="ghost"
                className="p-0"
              />
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-auto">
            <DataTable
              title="Files Uploaded"
              count={propertyDocument?.count}
              columns={propertyDocumentColumns}
              data={propertyDocument?.data}
              getRowKey={(row, index) => row.id ?? `doc-${index}`}
              emptyState={isErrorPropertyDocument ? "Could not load documents. Try again or check your connection." : "No documents uploaded for this property yet."}
              isLoading={isLoadingPropertyDocument}
              rowClassName="text-forest-830"
              className="h-[min(420px,calc(88vh-8rem))] border-forest-200 text-xs"
              inlineRowActions
              key="Document Listing"
              rowActions={[
                {
                  label: "View",
                  icon: <Eye className="w-4 h-4 text-forest-420" />,
                  onClick: (doc) => {
                    const url = doc?.media?.viewUrl;
                    if (url) window.open(url, "_blank", "noopener,noreferrer");
                  },
                },
                {
                  label: "Download",
                  icon: <Download className="w-4 h-4 text-forest-420" />,
                  onClick: (doc) => {
                    const url = doc?.media?.downloadUrl;
                    if (url) window.open(url, "_blank", "noopener,noreferrer");
                  },
                },
                {
                  label: "Delete",
                  icon: <Trash2 className="w-4 h-4 text-danger-500" />,
                  onClick: (doc) => {
                    setDeleteDocumentId(doc.id);
                    setOpen({ deleteDocumentDialog: true });
                  },
                  className: "text-danger-500 hover:bg-danger-50",
                }
              ]}
            />
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={open.deleteDocumentDialog}
        onOpenChange={(open) => {
          setOpen({ deleteDocumentDialog: open });
          if (!open) setDeleteDocumentId(null);
        }}
        isLoading={isDeletingPropertyDocument}
        title="Delete Document"
        description="Are you sure you want to delete this document? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={() => handleDeleteDocument(deleteDocumentId)}
      />
      <UploadDocumentDialog
        open={open.uploadDocumentDialog}
        onOpenChange={(value) => setOpen({ uploadDocumentDialog: value })}
        selectedFiles={selectedUploadFiles}
        onSelectedFilesChange={setSelectedUploadFiles}
        onUploadConfirm={handleUploadDocumentConfirm}
        isUploading={isUploadingPropertyDocument || isProcessingPropertyDocumentList}
      />
    </>
  );
};

export default DocumentListing;
