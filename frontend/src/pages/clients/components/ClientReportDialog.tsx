import { DateRangeFilter, FilterDropdown, Loader, SearchInput } from '@/components/common'
import { Button, ConfirmDialog, Dialog, DialogContent, DialogTitle } from '@/components/ui'
import { SortEnum } from '@/constants/enums'
import { formatDateTime } from '@/lib/helper'
import { useGetClientReports, useSendReportToClient, useDeleteClientReport } from '@/modules/clients'
import { Download, Eye, FileText, Send, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'

interface ClientReportDialogProps {
  selectedClient: {
    id: number;
    name: string;
    email: string;
  } | null;
  setSelectedClient;
}

const ClientReportDialog = ({ selectedClient, setSelectedClient }: ClientReportDialogProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortEnum | "Sort by:">("Sort by:");
  const [filters, setFilters] = useState({
    startDate: undefined as string | undefined,
    endDate: undefined as string | undefined,
  });
  const [isOpenDropdown, setOpenDropdown] = useState<string | null>(null);
  const [confirmResendId, setConfirmResendId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  
  const {data: clientReports, isPending: isClientReportsPending} = useGetClientReports(selectedClient?.id,{
    search: searchQuery,
    page: 1,
    size: 10,
    sort: sortOrder === "Sort by:" ? undefined : sortOrder,
    filters: filters.startDate || filters.endDate
      ? {
          startDate: filters.startDate,
          endDate: filters.endDate,
        }
      : undefined,
  });
  const { mutate: resendReportToClient, isPending: isResendingToClient } = useSendReportToClient();
  const { mutate: deleteReport, isPending: isDeletingReport } = useDeleteClientReport();

  const handleResendConfirm = () => {
    if (confirmResendId == null) return;
    resendReportToClient({ id: confirmResendId }, {
      onSuccess: () => {
        toast.success("Report resent successfully");
        setConfirmResendId(null);
      },
    });
  };

  const handleDeleteConfirm = () => {
    if (confirmDeleteId == null) return;
    deleteReport(confirmDeleteId, {
      onSuccess: () => {
        toast.success("Report delivery deleted successfully");
        setConfirmDeleteId(null);
      },
    });
  };
  
  return (
    <>
    <Dialog open onOpenChange={open => !open && setSelectedClient(null)}>
      <DialogContent className="max-w-3xl p-6 bg-white rounded-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <DialogTitle className="text-lg font-semibold text-forest-900">
              {selectedClient.name}'s Reports
            </DialogTitle>
            <p className="text-sm text-forest-500 mt-1">{selectedClient.email}</p>
          </div>
          <Button
            onClick={() => setSelectedClient(null)}
            icon={X}
            variant="ghost"
            className="p-0"
          />
        </div>
        <div className="mb-5 bg-white border border-forest-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search reports by property address..."
        />
        <DateRangeFilter
          isOpen={isOpenDropdown === "deliveryDate"}
          onToggle={()=> setOpenDropdown(prev => prev === "deliveryDate" ? null : "deliveryDate")}
          label="Filter by Delivery Date"
          startDate={filters.startDate}
          endDate={filters.endDate}
          onDateChange={(value) => {
            setFilters({
              startDate: value.startDate,
              endDate: value.endDate,
            });
          }}
          disableFutureDates
          width="w-[200px]"
          dropdownWidth="w-[430px]"
        />
        <FilterDropdown
          isOpen={isOpenDropdown === "sort"}
          onToggle={() => setOpenDropdown(prev => prev === "sort" ? null : "sort")}
          label="Sort"
          options={Object.values(SortEnum)}
          value={sortOrder}
          onSelect={(value) => {
            setSortOrder(value as SortEnum);
            setOpenDropdown(null);
          }}
          width="w-[120px]"
          dropdownWidth="w-[120px]"
        />
      </div>
        {searchQuery?.length > 0 && (
  <h4 className="text-sm text-forest-500 mt-2">
    {clientReports?.data?.length || 0} report{clientReports?.data?.length !== 1 ? "s" : ""} found for "{searchQuery}"
  </h4>
)}

{/* Main content area */}
{isClientReportsPending ? (
  <Loader fullScreen={false} className='xl:h-80 2xl:h-100' />
) : clientReports?.data?.length === 0 && !searchQuery ? (
  <div className="text-center xl:h-80 2xl:h-100 flex flex-col items-center justify-center gap-3">
    <p className="text-sm text-forest-500">No reports found for this client.</p>
  </div>
) : (
  <div className="space-y-3 overflow-y-auto xl:h-80 2xl:h-100">
    {clientReports?.data?.map(report => (
      <div
        key={report.clientReportDocumentId}
        className="bg-white border border-forest-200 rounded-lg p-4 hover:border-forest-340 transition-colors"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-forest-50 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-forest-450" />
              </div>
              <h4 className="flex-1 min-w-0 text-sm font-semibold text-forest-900 truncate">
                {report.propertyAddressSnapshot}
                <span className="ml-2 text-xs text-forest-500 font-normal rounded-lg bg-forest-50 p-2">v {report.version}</span>
              </h4>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1.5">
                <span className="text-forest-380">Delivered:</span>
                <span className="text-forest-560">{formatDateTime(report.sentAt)}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link to={report?.media?.url || "#"} target="_blank" className="text-ash-600" title="View Report">
              <Eye className="w-4 h-4" />
            </Link>
            <Button
              onClick={() => {
                if (report?.media?.url) window.open(report.media.downloadUrl, "_blank", "noopener,noreferrer");
              }}
              icon={Download}
              variant="ghost"
              className="p-2"
              title="Download Report"
            />
            <Button
              onClick={() => setConfirmResendId(report.clientReportDocumentId!)}
              icon={Send}
              variant="ghost"
              className="p-2"
              title="Resend to Client"
            />
            <Button
              onClick={() => setConfirmDeleteId(report.clientReportDocumentId!)}
              icon={Trash2}
              variant="ghost"
              className="p-2 text-danger-500 hover:bg-danger-50"
              title="Delete Report"
            />
          </div>
        </div>
      </div>
    ))}
  </div>
)}
      </DialogContent>
    </Dialog>

    {/* Resend Confirmation */}
    <ConfirmDialog
      open={confirmResendId != null}
      onOpenChange={(open) => !open && setConfirmResendId(null)}
      isLoading={isResendingToClient}
      title="Resend Report"
      description={`Are you sure you want to resend this report to ${selectedClient?.name}?`}
      confirmText="Resend"
      loadingText="Sending..."
      onConfirm={handleResendConfirm}
    />

    {/* Delete Report Confirmation */}
    <ConfirmDialog
      open={confirmDeleteId != null}
      onOpenChange={(open) => !open && setConfirmDeleteId(null)}
      isLoading={isDeletingReport}
      title="Delete Report Delivery"
      description="Are you sure you want to delete this report delivery? This action cannot be undone."
      confirmText="Delete"
      variant="danger"
      onConfirm={handleDeleteConfirm}
    />
    </>
  )
}

export default ClientReportDialog;