import { Upload, Eye, Download, Trash2 } from "lucide-react";
import { useState } from "react";
import { DataTable, FilterDropdown, SearchInput, PageTitle, DateRangeFilter } from "@/components/common";
import { ConfirmDialog } from "@/components/ui";
import { toast } from "react-toastify";
import { documentColumns } from "@/constants/constants";
import { UploadDocumentDialog } from "./components";
import { getMediaTypeForFile, StatusLabelToKey } from "@/lib/helper";
import { useDeleteDocument, useGetDocumentList, useProcessDocuments } from "@/modules/documents/queries";
import { useUploadPropertyDocument } from "@/modules/property-detail";
import { uploadWithSTS } from "@/utils/aws";
import UploadDocumentLoader from "../properties/components/UploadDocumentLoader";
import {
  PropertyDocumentStatusEnum,
  PropertyDocumentStatusLabels,
  SortEnum,
} from "@/constants/enums";

export default function DocumentsPage() {
  const [selectedUploadFiles, setSelectedUploadFiles] = useState<File[]>([]);
  const [isStsUploading, setIsStsUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<{
    status: keyof typeof PropertyDocumentStatusEnum | "All Statuses";
    startDate: string;
    endDate: string;
  }>({ status: "All Statuses", startDate: "", endDate: "" });
  const [dialogOpen, setDialogOpen] = useState({ open: "", data: null });
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);
  const [listingSort, setListingSort] = useState<{ sortBy?: string; sort?: SortEnum }>({});

  const { mutateAsync: uploadDocumentAsync, isPending: isUploadingDocument } = useUploadPropertyDocument();
  const { mutateAsync: processDocumentsAsync, isPending: isProcessingDocuments } = useProcessDocuments();

  const {
    data: documentList,
    isPending: isDocumentListPending,
    isError: isErrorDocument,
  } = useGetDocumentList({
    search: searchQuery,
    ...(filters.status !== "All Statuses"
      ? {
        status:
          PropertyDocumentStatusEnum[
          filters.status as keyof typeof PropertyDocumentStatusEnum
          ],
      }
      : {}),
    ...(filters.startDate || filters.endDate
      ? {
        filters: {
          startDate: filters.startDate,
          endDate: filters.endDate,
        },
      }
      : {}),
    ...(listingSort.sortBy && listingSort.sort
      ? { sortBy: listingSort.sortBy, sortOrder: listingSort.sort }
      : {}),
    page: currentPage,
    size: itemsPerPage,
  });

  const { mutate: deleteDocument, isPending: isDeletingDocument } = useDeleteDocument();

  const handleDeleteDocument = (id?: number | null) => {
    if (!id) return;

    deleteDocument([id], {
      onSuccess: () => {
        setDialogOpen(null);
        toast.success("Document deleted successfully");
      },
    });
  };

  const handleUploadConfirm = async ({ selectedFiles }: { selectedFiles: File[] }) => {
    const uploadedItems: Array<{ mediaId?: number; propertyId?: number }> = [];
    setDialogOpen(null);

    try {
      for (const file of selectedFiles) {
        const response = await uploadDocumentAsync({
          mediaType: getMediaTypeForFile(file.name),
          fileName: file.name,
          isPublic: false,
          meta: {
            extension: file.name.split('.').pop(),
            mime_type: file.type,
            name: file.name,
            size: file.size,
          },
        });

        setIsStsUploading(true);

        await uploadWithSTS(
          file,
          {
            AccessKeyId: response.access_key_id,
            SecretAccessKey: response.secret_access_key,
            SessionToken: response.session_token,
            Path: response.file_path,
          },
        );

        uploadedItems.push({ mediaId: response.id });
      }

      if (uploadedItems.length) {
        await processDocumentsAsync({ items: uploadedItems.map(item => ({ mediaId: item.mediaId })) });
        toast.success(`${uploadedItems.length} document(s) uploaded and queued for processing.`);
      }
    } catch {
      toast.error('Document upload failed. Please try again.');
    } finally {
      setSelectedUploadFiles([]);
      setIsStsUploading(false);
    }
  };

  const isBusy = isUploadingDocument || isStsUploading || isProcessingDocuments;

  const onSelectDocument = (id: string) => {
    setSelectedDocuments((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleDeleteAllDocuments = () => {
    deleteDocument(selectedDocuments.map(Number), {
      onSuccess: () => {
        toast.success("All documents deleted successfully");
        setDialogOpen(null);
        setSelectedDocuments([]);
      },
    });
  };

  if (isBusy) {
    return <UploadDocumentLoader files={selectedUploadFiles} onComplete={() => { }} />;
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="px-6 py-5 space-y-5">
        <PageTitle title="Documents" description="Upload and manage property documents and media" buttonText="Upload Files" onButtonClick={() => setDialogOpen({ open: "upload", data: null })} ButtonIcon={Upload} />
        <div className="mb-5 bg-white border border-forest-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by name, or property..."
          />
          <DateRangeFilter
            label="Delivery Date"
            startDate={filters.startDate}
            endDate={filters.endDate}
            onDateChange={(value) => {
              setFilters({
                ...filters,
                startDate: value.startDate,
                endDate: value.endDate,
              });
            }}
            isOpen={openDropdown === "deliveryDate"}
            onToggle={() => setOpenDropdown((prev) => (prev === "deliveryDate" ? null : "deliveryDate"))}
            width="w-[180px]"
            dropdownWidth="w-[430px]"
            disableFutureDates
          />
          <FilterDropdown
            isOpen={openDropdown === "status"}
            onToggle={() => setOpenDropdown(prev => prev === "status" ? null : "status")}
            label="Status"
            options={[
              "All Statuses",
              ...Object.keys(PropertyDocumentStatusEnum)
                .filter((key) => isNaN(Number(key)))
                .map((key) => PropertyDocumentStatusLabels[key] ?? key),
            ]}
            value={
              filters.status === "All Statuses"
                ? "All Statuses"
                : PropertyDocumentStatusLabels[filters.status] ?? filters.status
            }
            onSelect={(value) => {
              const enumKey = value === "All Statuses" ? "All Statuses" : StatusLabelToKey[value];
              setFilters({
                ...filters,
                status: enumKey as keyof typeof PropertyDocumentStatusEnum | "All Statuses",
              });
              setOpenDropdown(null);
            }}
            width="w-[200px]"
            dropdownWidth="w-[200px]"
          />
        </div>

        {/* Documents Table */}
        <DataTable
          title="All Documents"
          actionButtons={selectedDocuments.length > 0 && [
            {
              label: "Delete All",
              icon: Trash2,
              onClick: () => setDialogOpen({ open: "deleteAll", data: selectedDocuments }),
              variant: "outline",
              className: "text-danger-500 border-danger-500 hover:bg-danger-50",
            }
          ]}
          count={documentList?.total}
          listingSort={{
            ...listingSort,
            onChange: (next) => {
              setListingSort(next);
              setCurrentPage(1);
            },
          }}
          columns={documentColumns({
            onSelectDocument,
            selectedDocuments,
          })}
          selectedRowKeys={new Set(selectedDocuments)}
          onSelectedRowKeysChange={(next) => setSelectedDocuments(Array.from(next))}
          data={documentList?.data}
          getRowKey={(doc) => doc.id}
          emptyState={"No documents on this page."}
          rowActions={[
            {
              label: "View",
              icon: <Eye className="w-4 h-4 text-forest-420" />,
              onClick: (doc) => doc?.media?.viewUrl && window.open(doc.media.viewUrl, "_blank", "noopener,noreferrer"),
            },
            {
              label: "Download",
              icon: <Download className="w-4 h-4 text-forest-420" />,
              onClick: (doc) => doc?.media?.downloadUrl && window.open(doc.media.downloadUrl, "_blank", "noopener,noreferrer"),
            },
            {
              label: "Delete",
              icon: <Trash2 className="w-4 h-4 text-danger-500" />,
              className: "text-danger-500 hover:bg-danger-50",
              onClick: (doc) => setDialogOpen({ open: "delete", data: doc }),
            },
          ]}
          isLoading={isDocumentListPending}
          pagination={{
            currentPage,
            totalPages: Math.ceil((documentList?.total || 0) / itemsPerPage),
            totalItems: documentList?.total,
            itemsPerPage,
            onPageChange: (page) => setCurrentPage(page),
            onRowsPerPageChange: (rows) => {
              setItemsPerPage(rows);
              setCurrentPage(1);
            },
          }}
        />

      </div>

      {/* Upload Document Dialog */}
      <UploadDocumentDialog
        isUploading={isBusy}
        open={dialogOpen?.open === "upload"}
        onOpenChange={(open) => setDialogOpen({ open: open ? "upload" : "", data: null })}
        selectedFiles={selectedUploadFiles}
        onSelectedFilesChange={setSelectedUploadFiles}
        onUploadConfirm={() => {
          handleUploadConfirm({ selectedFiles: selectedUploadFiles });
        }}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={dialogOpen?.open === "deleteAll" || dialogOpen?.open === "delete"}
        onOpenChange={() => setDialogOpen({ open: "", data: null })}
        title={dialogOpen?.open === "deleteAll" ? "Delete All Documents" : "Delete Document"}
        description={dialogOpen?.open === "deleteAll" ? "Are you sure you want to delete all documents? This action cannot be undone." : `Are you sure you want to delete "${dialogOpen?.data?.media?.meta?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={dialogOpen?.open === "deleteAll" ? handleDeleteAllDocuments : () => handleDeleteDocument(dialogOpen?.data?.id)}
        variant="danger"
        isLoading={isDeletingDocument}
        loadingText="Deleting..."
      />
      {/* <CopilotSidebar
          documents={documents}
          onUploadDocumentsFromChat={handleUploadFromChat}
        /> */}
    </div>
  );
}