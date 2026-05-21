import { useState } from "react";
import { clientColumns } from "@/constants/constants";
import { DataTable, DateRangeFilter, PageTitle, SearchInput } from "@/components/common";
import { ConfirmDialog } from "@/components/ui";
import { useGetClientList, useDeleteClient } from "@/modules/clients";
import { ClientReportDialog, ClientFormDialog } from "./components";
import { Eye, Pencil, Trash2, UserPlus } from "lucide-react";
import { toast } from "react-toastify";
import { SortEnum } from "@/constants/enums";

// ─── Constants ────────────────────────────────────────────────────────────────
const DEFAULT_ITEMS_PER_PAGE = 5;

// ─── Types ────────────────────────────────────────────────────────────────────
type DialogState =
  | { type: "add" }
  | { type: "edit"; data: { id: number; name: string; email: string } }
  | { type: "delete"; data: { id: number; name: string; email: string } }
  | { type: "reports"; data: { id: number; name: string; email: string } }
  | null;

// ─── Component ──────────────────────────────────────────────────────────────
export default function ClientsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    startDate: undefined as string | undefined,
    endDate: undefined as string | undefined,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [listingSort, setListingSort] = useState<{ sortBy?: string; sort?: SortEnum }>({});

  const { data: clientList, isPending: isClientListPending } = useGetClientList({
    search: searchQuery,
    ...(listingSort.sortBy && listingSort.sort
      ? { sortBy: listingSort.sortBy, sortOrder: listingSort.sort }
      : {}),
    page: currentPage,
    size: itemsPerPage,
    filters: filters.startDate || filters.endDate
      ? {
          startDate: filters.startDate,
          endDate: filters.endDate,
        }
      : undefined,
  });

  const { mutate: deleteClient, isPending: isDeleting } = useDeleteClient();

  const handleDeleteConfirm = () => {
    if (dialog?.type !== "delete") return;
    deleteClient(dialog.data.id, {
      onSuccess: () => {
        toast.success("Client deleted successfully");
        setDialog(null);
      },
    });
  };

  return (
    <>
      <div className="flex-1 overflow-auto">
        <div className="px-6 py-6 space-y-5">
          <PageTitle
            title="Clients"
            description="Manage and engage with your clients"
            buttonText="Add Client"
            onButtonClick={() => setDialog({ type: "add" })}
            ButtonIcon={UserPlus}
          />
          <div className="bg-white border border-forest-200 rounded-xl p-3 flex flex-wrap items-center gap-3">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search by client name or email..."
            />
            <DateRangeFilter
              label="Delivery Date"
              startDate={filters.startDate}
              endDate={filters.endDate}
              onDateChange={(value) => {
                setFilters({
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
          </div>

          <DataTable
            title="All Clients"
            count={clientList?.total}
            listingSort={{
              ...listingSort,
              onChange: (next) => {
                setListingSort(next);
                setCurrentPage(1);
              },
            }}
            columns={clientColumns(setDialog)}
            data={clientList?.data}
            getRowKey={client => client.id}
            isLoading={isClientListPending}
            emptyState="No clients found."
            rowActions={[
              {
                label: "View Reports",
                icon: <Eye className="w-4 h-4 text-forest-420" />,
                onClick: (client) => setDialog({ type: "reports", data: client as any }),
              },
              {
                label: "Edit",
                icon: <Pencil className="w-4 h-4 text-forest-420" />,
                onClick: (client) => setDialog({ type: "edit", data: client as any }),
              },
              {
                label: "Delete",
                icon: <Trash2 className="w-4 h-4 text-danger-500" />,
                onClick: (client) => setDialog({ type: "delete", data: client as any }),
                className: "text-danger-500 hover:bg-danger-50",
              },
            ]}
            pagination={{
              currentPage,
              totalPages: Math.ceil((clientList?.total || 0) / itemsPerPage),
              totalItems: clientList?.total,
              itemsPerPage,
              onPageChange: setCurrentPage,
              onRowsPerPageChange: (rows) => {
                setItemsPerPage(rows);
                setCurrentPage(1);
              },
            }}
          />
        </div>
      </div>

      {/* Add / Edit Client */}
      {(dialog?.type === "add" || dialog?.type === "edit") && (
        <ClientFormDialog
          open
          onOpenChange={(open) => !open && setDialog(null)}
          mode={dialog.type}
          client={dialog.type === "edit" ? dialog.data : null}
          onSuccess={() => setDialog(null)}
        />
      )}

      {/* Delete Client Confirmation */}
      <ConfirmDialog
        open={dialog?.type === "delete"}
        onOpenChange={(open) => !open && setDialog(null)}
        isLoading={isDeleting}
        title="Delete Client"
        description={`Are you sure you want to delete "${dialog?.type === "delete" ? dialog.data.name : ""}"? All associated report deliveries will also be removed. This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDeleteConfirm}
      />

      {/* View Reports Modal */}
      {dialog?.type === "reports" && (
        <ClientReportDialog
          selectedClient={dialog.data}
          setSelectedClient={(client) => setDialog(client ? { type: "reports", data: client } : null)}
        />
      )}
    </>
  );
}