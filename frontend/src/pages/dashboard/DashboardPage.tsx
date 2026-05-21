import { Eye, FileText, MapPin, Pencil, Send, ShieldAlert, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import {GenerateReportDialog, ReportSendToClientDialog, ReportViewerModal} from "@/pages/reports/components";
import { DataTable, PageTitle } from "@/components/common";
import { DashboardStats, ActivePropertyCard} from "./components";
import { ReportListingItem, useDownloadReport, useGetReportListing, useReportSendToClient } from "@/modules/report";
import {  useDeleteProperty, useGetPropertyListing } from "@/modules/property-detail";
import { clientColumns, propertyColumns, reportColumn } from "@/constants/constants";
import { Button, ConfirmDialog } from "@/components/ui";
import { useDeleteClient, useGetClientList } from "@/modules/clients/queries";
import { ReportStatusEnum, SortEnum } from "@/constants/enums";
import { SendToClientRecipient } from "../reports/components/report-generation/ReportSendToClientDialog";
import { toast } from "react-toastify";
import { ClientFormDialog, ClientReportDialog } from "../clients/components";
import { buildReportPdfFilename, downloadBlobAsFile } from "@/lib/helper";

export default function DashboardPage() {
  const navigate = useNavigate();

  const [dialog, setDialog] = useState<{ type: string | null; data: unknown }>({
    type: null,
    data: null,
  });
  const [viewerConfig, setViewerConfig] = useState(null);
  const [selectedProperties, setSelectedProperties] = useState<string[]>([]);
  const [propertyListingSort, setPropertyListingSort] = useState<{ sortBy?: string; sort?: SortEnum }>({});
  const [reportListingSort, setReportListingSort] = useState<{ sortBy?: string; sort?: SortEnum }>({});
  const [clientListingSort, setClientListingSort] = useState<{ sortBy?: string; sort?: SortEnum }>({});

  const { data: propertyListing, isPending: isPropertyListingPending } = useGetPropertyListing({
    page: 1,
    size: 5,
    ...(propertyListingSort.sortBy && propertyListingSort.sort
      ? { sortBy: propertyListingSort.sortBy, sortOrder: propertyListingSort.sort }
      : {}),
  });
  const { mutate: deleteProperty, isPending: isDeletePending } = useDeleteProperty();

  const { data: reportListing, isPending: isReportListingPending } = useGetReportListing({
    page: 1,
    size: 5,
    ...(reportListingSort.sortBy && reportListingSort.sort
      ? { sortBy: reportListingSort.sortBy, sortOrder: reportListingSort.sort }
      : {}),
  });
  const { mutate: downloadReport, isPending: isDownloading } = useDownloadReport();
  const { mutate: sendReportToClient, isPending: isSendingToClient } = useReportSendToClient();

  const { data: clientList, isPending: isClientListPending } = useGetClientList({
    page: 1,
    size: 5,
    ...(clientListingSort.sortBy && clientListingSort.sort
      ? { sortBy: clientListingSort.sortBy, sortOrder: clientListingSort.sort }
      : {}),
  });
  const { mutate: deleteClient, isPending: isDeletingClient } = useDeleteClient();

  const onSelectProperty = (propertyId: string) => {
    setSelectedProperties((prev) =>
      prev.includes(propertyId) ? prev.filter((id) => id !== propertyId) : [...prev, propertyId],
    );
  };

  const handleDeleteProperty = (propertyId: number) => {
    deleteProperty([propertyId], {
      onSuccess: () => {
        toast.success("Property deleted successfully");
        setDialog({type: null, data: null});
        
      },
      onError: () => {
        console.error("Failed to delete property");
      }
    });
  };

  const handleDeleteAllProperties = () => {
    deleteProperty(selectedProperties.map(Number), {
      onSuccess: () => {
        toast.success("All properties deleted successfully");
        setDialog({ type: null, data: null });
        setSelectedProperties([]);
      },
    });
  };

  const handleDeleteClient = (clientId: number) => {
    deleteClient(clientId, {
      onSuccess: () => {
        setDialog({type: null, data: null});
        toast.success("Client deleted successfully");
      },
      onError: () => {
        console.error("Failed to delete client");
      }
    });
  };

  const handleViewReport = (report: ReportListingItem) => {
    setViewerConfig({
      propertyId: report.propertyId.toString(),
      id: report.id != null ? String(report.id) : undefined,
      reportType: "Insight",
      address: report.address,
      city: report.county,
      state: report.state,
    });
  };

  const ViewAll = ({type}: {type: "properties" | "reports" | "clients"}) => {
    return (
      <div className="flex items-center gap-2 justify-between mt-8 mb-4">
        <h3 className="text-lg font-semibold text-primary">Recent {type?.charAt(0).toUpperCase() + type?.slice(1)}</h3>
        <Button variant="primary" onClick={() => {navigate(`/${type}`);}}>
          View All
        </Button> 
      </div>
    );
  };

  const handleDeleteAction = (type: "deleteProperty" | "deleteClient", id: number) => {
    if (type === "deleteClient") {
      handleDeleteClient(Number(id));
    } else if (type === "deleteProperty") {
      handleDeleteProperty(Number(id));
    }
  };

  return (
      <div className="px-6 py-6">
        <PageTitle title="Dashboard" description="Prioritize active property work and deliverables" buttonText="Start New Property" ButtonIcon={MapPin} onButtonClick={()=> setDialog({type: "report", data: null})} />        
        <DashboardStats />

        <ActivePropertyCard />
        <div className="px-2">
          {/* Property Listing  */}
          <div className="mt-8 mb-4">
              <ViewAll type="properties" />
              <DataTable
                title=""
                listingSort={{
                  ...propertyListingSort,
                  onChange: setPropertyListingSort,
                }}
                actionButtons={
                  selectedProperties.length > 0
                    ? [
                        {
                          label: "Delete All",
                          icon: Trash2,
                          onClick: () => setDialog({ type: "deleteAllProperties", data: null }),
                          variant: "outline" as const,
                          className: "text-danger-500 border-danger-500 hover:bg-danger-50",
                        },
                      ]
                    : undefined
                }
                columns={propertyColumns({
                  navigate,
                  onSelectProperty,
                  selectedProperties,
                })}
                selectedRowKeys={new Set(selectedProperties)}
                onSelectedRowKeysChange={(next) => setSelectedProperties(Array.from(next))}
                data={propertyListing?.data}
                getRowKey={(property) => property.propertyId}
                emptyState="No properties found."
                isLoading={isPropertyListingPending}
                rowActions={[
                  {
                    label: "View Property",
                    icon: <Eye className="w-4 h-4 text-forest-420" />,
                    onClick: (property) =>
                      navigate(`/properties/${property.propertyId}`, {
                        state: { propertyData: property },
                      }),
                  },
                  {
                    label: "Resolve Conflicts",
                    icon: <ShieldAlert className="w-4 h-4 text-forest-420" />,
                    onClick: (property) => navigate(`/properties/${property.propertyId}`, { state: { activeTab: "conflicts" } }),
                    disabled: (property) => property.conflicts === "No",
                  },
                  {
                    label: "Delete Property",
                    icon: <Trash2 className="w-4 h-4 text-danger-500" />,
                    onClick: (property) => setDialog({type: "deleteProperty", data: property}),
                    className: "text-danger-500 hover:bg-danger-50",
                  },
                ]}
                className="my-4 max-h-[400px]"
              />
          </div>

          {/* Report Listing  */}
          <div>
              <ViewAll type="reports" />
            <DataTable
              title=""
              listingSort={{
                ...reportListingSort,
                onChange: setReportListingSort,
              }}
              columns={reportColumn(handleViewReport)}
              data={reportListing?.data}
              getRowKey={(report, index) =>
                report.id != null ? String(report.id) : `${report.propertyId}-${index}`
              }
              emptyState="No reports found."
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
                  disabled: () => isDownloading,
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
                  onClick: (report) => setDialog({type: "sendToClient", data: report}),
                  disabled: (report) =>
                    ReportStatusEnum[report.status] === ReportStatusEnum.draft,
                },
              ]}
              className="my-4 max-h-[400px]"
            />
          </div>

          {/* Client Listing  */}
          <div>
            <ViewAll type="clients" />

          <DataTable
            title=""
            listingSort={{
              ...clientListingSort,
              onChange: setClientListingSort,
            }}
            columns={clientColumns(setDialog)}
            data={clientList?.data}
            getRowKey={(client) => client.id}
            emptyState="No clients found."
            isLoading={isClientListPending}
            rowActions={[
              {
                label: "View Reports",
                icon: <Eye className="w-4 h-4 text-forest-420" />,
                onClick: (client) => setDialog({type: "reports", data: client}),
              },
              {
                label: "Edit",
                icon: <Pencil className="w-4 h-4 text-forest-420" />,
                onClick: (client) => setDialog({
                  type: "edit",
                  data: { id: client.id, name: client.name, email: client.email }, // explicit mapping
                }),
              },
              {
                label: "Delete",
                icon: <Trash2 className="w-4 h-4 text-danger-500" />,
                onClick: (client) => setDialog({type: "deleteClient", data: client}),
                className: "text-danger-500 hover:bg-danger-50",
              },
            ]}
            className="my-4 max-h-[400px]"
          />
          </div>

        </div>

      {/* Generate Report Dialog */}
      <GenerateReportDialog
        title="Find Property"
        description="Start searching property"
        propertyForm={true}
        open={dialog?.type === "report"}
        onOpenChange={(open) => setDialog({type: open ? "report" : null, data: null})}
        onGenerateReport={(data) => {
          setDialog({type: null, data: null});
          const propertyId = data?.realestatePropertyId ?? data?.propertyId;
          navigate(`/properties/${propertyId}`, {
            state: {
              propertyData: data,
              realestatePropertyId: data?.realestatePropertyId,
            },
          });
        }}
      />
      {viewerConfig && (
        <ReportViewerModal
          open
          onOpenChange={open => !open && setViewerConfig(null)}
          {...viewerConfig}
        />
      )}
      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        title={
          dialog?.type === "deleteAllProperties"
            ? "Delete All Properties"
            : dialog?.type === "deleteProperty"
              ? "Delete Property"
              : "Delete Client"
        }
        variant="danger"
        description={
          dialog?.type === "deleteAllProperties"
            ? "Are you sure you want to delete all selected properties? This action cannot be undone."
            : dialog?.type === "deleteProperty"
              ? "Are you sure you want to delete this property? This action cannot be undone."
              : "Are you sure you want to delete this client? This action cannot be undone."
        }
        open={
          dialog?.type === "deleteProperty" ||
          dialog?.type === "deleteClient" ||
          dialog?.type === "deleteAllProperties"
        }
        onOpenChange={(open) => !open && setDialog({ type: null, data: null })}
        onConfirm={() => {
          if (dialog?.type === "deleteAllProperties") {
            handleDeleteAllProperties();
          } else if (dialog?.type === "deleteProperty") {
            const row = dialog.data as { propertyId?: string | number };
            handleDeleteProperty(Number(row?.propertyId));
          } else if (dialog?.type === "deleteClient") {
            const row = dialog.data as { id?: number };
            handleDeleteAction("deleteClient", Number(row?.id));
          }
        }}
        isLoading={isDeletePending || isDeletingClient}
      />

      {dialog?.type === "edit" && (
        <ClientFormDialog
          open
          onOpenChange={(open) => !open && setDialog({ type: null, data: null })}
          mode={dialog.type}
          client={
            dialog.type === "edit"
              ? (dialog.data as { id: number; name: string; email: string })
              : null
          }
          onSuccess={() => setDialog({ type: null, data: null })}
        />
      )}

        {dialog?.type === "reports" && (
        <ClientReportDialog
          selectedClient={
            dialog.data as { id: number; name: string; email: string } | null
          }
          setSelectedClient={(client) =>
            setDialog(client ? { type: "reports", data: client } : { type: null, data: null })
          }
        />
      )}

      <ReportSendToClientDialog
        open={dialog?.type === "sendToClient"}
        onOpenChange={(open) => {
          setDialog((prev) => ({type: open ? "sendToClient" : null, data: prev.data}));
        }}
        onSend={(recipients: SendToClientRecipient[]) => {
          const report = dialog.data as ReportListingItem;
          const reportId = Number(report?.id);

          sendReportToClient(
            {
              id: reportId,
              propertyId: Number(report?.propertyId),
              to: recipients.map((r) => ({ name: r.clientName, email: r.clientEmail })),
            },
            {
              onSuccess: () => {
                toast.success("Report sent to client successfully.");
                setDialog({type: null, data: null});
              },
            }
          );
        }}
        isSending={isSendingToClient}
        sendBtn="Send Report"
      />
    </div>
  );
}