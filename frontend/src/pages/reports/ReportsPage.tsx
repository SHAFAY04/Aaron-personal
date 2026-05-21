import { Eye, FileText, Loader2, Send } from "lucide-react";
import { useState, useCallback } from "react";
import { useDownloadReport, useGetReportListing, useReportSendToClient } from "../../modules/report/queries";
import { GenerateReportDialog, ReportViewerModal, ReportSendToClientDialog } from "@/pages/reports/components";
import { DataTable, PageTitle, SearchInput, FilterDropdown } from "@/components/common";
import { REPORT_STATUS_LABELS, reportColumn } from "@/constants/constants";
import { toast } from "react-toastify";

import type { ReportListingItem } from "@/modules/report/types";
import { ViewerConfig } from "@/types/reportPage.types";
import { ReportStatusEnum, SortEnum } from "@/constants/enums";
import { buildReportPdfFilename, downloadBlobAsFile } from "@/lib/helper";
import type { SendToClientRecipient } from "@/pages/reports/components/report-generation/ReportSendToClientDialog";

const DEFAULT_ITEMS_PER_PAGE = 5;
const STATUS_OPTIONS = ["All Status", "Draft", "Completed"] as const;

const parseAddressParts = (address = "") => {
  const [street = "", cityState = ""] = address.split(",").map(s => s.trim());
  const parts = cityState.split(" ");
  return { street, city: parts[0] ?? "", state: parts.at(-1) ?? "" };
};

const REPORT_STATUS_VALUES: Record<string, ReportStatusEnum | ""> = {
  "All Status": "",
  ...Object.fromEntries(
    Object.entries(REPORT_STATUS_LABELS).map(([key, label]) => [label, Number(key)])
  ),
};

const ReportsPage = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [viewerConfig, setViewerConfig] = useState<ViewerConfig>(null);
  const [generateReportOpen, setGenerateReportOpen] = useState(false);
  const [sendToClientOpen, setSendToClientOpen] = useState(false);
  const [selectedReportForClient, setSelectedReportForClient] = useState<ReportListingItem | null>(null);
  const [listingSort, setListingSort] = useState<{ sortBy?: string; sort?: SortEnum }>({});

  const { mutate: downloadReport, isPending: isDownloading } = useDownloadReport();
  const { mutate: sendReportToClient, isPending: isSendingToClient } = useReportSendToClient();

  const { data: reportListing, isPending: isReportListingPending } = useGetReportListing({
    ...(searchQuery ? { search: searchQuery } : {}),
    ...(selectedStatus !== "All Status" ? { status: REPORT_STATUS_VALUES[selectedStatus] } : {}),
    ...(listingSort.sortBy && listingSort.sort
      ? { sortBy: listingSort.sortBy, sortOrder: listingSort.sort }
      : {}),
    page: currentPage,
    size: itemsPerPage,
  });


  const totalPages = Math.max(1, Math.ceil(reportListing?.total / itemsPerPage));

  const openViewer = useCallback((config: NonNullable<ViewerConfig>) => {
    setViewerConfig(config);
  }, []);

  const handleViewReport = useCallback((report: ReportListingItem) => {
    openViewer({
      propertyId: report.propertyId.toString(),
      id: report.id != null ? String(report.id) : undefined,
      reportType: "Insight",
      address: report.address,
      city: report.county,
      state: report.state,
    });
  }, [openViewer]);

  const handleGenerateReport = useCallback((data: any) => {
    setGenerateReportOpen(false);
    const { street, city, state } = parseAddressParts(data.address);
    openViewer({
      propertyId: data.propertyId?.toString() ?? "",
      reportType: data.reportType,
      address: street,
      city,
      state,
    });
  }, [openViewer]);

  const handleSendToClient = useCallback((report: ReportListingItem) => {
    setSelectedReportForClient(report);
    setSendToClientOpen(true);
  }, []);

  return (
    <>
      <div className="flex-1 overflow-auto">
        <div className="px-6 py-5 space-y-5">
          <PageTitle
            title="Reports"
            description="Generate and view detailed property reports"
          />

          <div className="bg-white border border-forest-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search by property name"
            />
            <FilterDropdown
              label="Status"
              value={selectedStatus}
              options={[...STATUS_OPTIONS]}
              onSelect={(status) => { setSelectedStatus(status); setStatusDropdownOpen(false); }}
              isOpen={statusDropdownOpen}
              onToggle={() => setStatusDropdownOpen(v => !v)}
              width="w-[130px]"
            />
          </div>

          <DataTable
            title="All Reports"
            count={reportListing?.total || 0}
            listingSort={{
              ...listingSort,
              onChange: (next) => {
                setListingSort(next);
                setCurrentPage(1);
              },
            }}
            columns={reportColumn(handleViewReport)}
            data={reportListing?.data || []}
            getRowKey={(r, index) => (r.id != null ? String(r.id) : `${r.propertyId}-${index}`)}
            emptyState={searchQuery.trim() ? "No reports found matching your filters." : "No reports available."}
            isLoading={isReportListingPending}
            rowActions={[
              {
                label: "View Report",
                icon: <Eye className="w-4 h-4 text-forest-420" />,
                onClick: (report) => handleViewReport(report as ReportListingItem),
              },
              {
                label: "Download Report",
                isLoading: () => isDownloading,
                icon: <FileText className="w-4 h-4 text-forest-420" />,
                disabled: (report) => isDownloading,
                onClick: (report, _index, closeMenu) => {
                  downloadReport(
                    {
                      propertyId: Number(report.propertyId),
                      reportType: "Insight",
                    },
                    {
                      onSuccess: (response) => {
                        const filename = buildReportPdfFilename({
                          propertyId: report.propertyId,
                          address: report.address,
                          city: report.county,
                          state: report.state,
                        });
                        downloadBlobAsFile({ data: response, filename, mimeType: "application/pdf" });
                        closeMenu();
                        toast.success("PDF downloaded successfully!");
                      },
                      onError: (err: any) => {
                        console.error("Download PDF error:", err);
                        toast.error("Failed to download PDF");
                      },
                    }
                  );
                },
                closeOnClick: false,
              },
              {
                label: "Send to Client",
                icon: <Send className="w-4 h-4 text-forest-420" />,
                onClick: (report) => handleSendToClient(report as ReportListingItem),
                disabled: (report) => Number(report.status) === ReportStatusEnum.draft
              },
            ]}
            pagination={{
              currentPage,
              totalPages,
              totalItems: reportListing?.total || 0,
              itemsPerPage,
              onPageChange: setCurrentPage,
              onRowsPerPageChange: (rows) => {
                setItemsPerPage(rows);
                setCurrentPage(1);
              },
            }}
          />

          {viewerConfig && (
            <ReportViewerModal
              open
              onOpenChange={open => !open && setViewerConfig(null)}
              {...viewerConfig}
            />
          )}

          <GenerateReportDialog
            open={generateReportOpen}
            onOpenChange={setGenerateReportOpen}
            onGenerateReport={handleGenerateReport}
          />

          {/* --- Updated ReportSendToClientDialog --- */}
          <ReportSendToClientDialog
            open={sendToClientOpen}
            onOpenChange={(open) => {
              setSendToClientOpen(open);
              if (!open) setSelectedReportForClient(null);
            }}
            onSend={(recipients: SendToClientRecipient[]) => {
              if (!selectedReportForClient) return;

              const reportId = Number(selectedReportForClient.id ?? selectedReportForClient.propertyId);

              sendReportToClient(
                {
                  id: reportId,
                  propertyId: selectedReportForClient.propertyId,
                  to: recipients.map((r) => ({ name: r.clientName, email: r.clientEmail })),
                },
                {
                  onSuccess: () => {
                    toast.success("Report sent to client successfully.");
                    setSendToClientOpen(false);
                    setSelectedReportForClient(null);
                  },
                }
              );
            }}
            isSending={isSendingToClient}
            sendBtn="Send Report"
          />
        </div>
      </div>
    </>
  );
};

export default ReportsPage;